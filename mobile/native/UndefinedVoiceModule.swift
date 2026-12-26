internal import ExpoModulesCore
import AVFoundation
import Speech

// Short, local-only recognition; never writes audio to disk or uses a network fallback.
class UndefinedVoiceModule: Module {
  private var pending: Promise?
  private var engine: AVAudioEngine?
  private var request: SFSpeechAudioBufferRecognitionRequest?
  private var task: SFSpeechRecognitionTask?
  private var timeout: DispatchWorkItem?
  private var generation = 0
  private var latest = ""
  private var installedTap = false
  private var sessionActive = false
  private var priorCategory: AVAudioSession.Category?
  private var priorMode: AVAudioSession.Mode?
  private var priorOptions: AVAudioSession.CategoryOptions = []

  public func definition() -> ModuleDefinition {
    Name("UndefinedVoice")
    AsyncFunction("available") { (locale: String) -> Bool in
      guard ["tr-TR", "en-US"].contains(locale), let recognizer = SFSpeechRecognizer(locale: Locale(identifier: locale)) else { return false }
      return recognizer.supportsOnDeviceRecognition && recognizer.isAvailable
    }.runOnQueue(.main)
    AsyncFunction("recognize") { (locale: String, promise: Promise) in
      guard self.pending == nil else { promise.reject("busy", "Recognition already active"); return }
      guard ["tr-TR", "en-US"].contains(locale),
            let recognizer = SFSpeechRecognizer(locale: Locale(identifier: locale)),
            recognizer.supportsOnDeviceRecognition, recognizer.isAvailable else {
        promise.reject("unavailable", "On-device recognition unavailable"); return
      }
      self.pending = promise
      self.generation += 1
      let token = self.generation
      SFSpeechRecognizer.requestAuthorization { status in
        DispatchQueue.main.async {
          guard self.generation == token, self.pending != nil else { return }
          guard status == .authorized else { self.finish(nil, "permission"); return }
          AVAudioSession.sharedInstance().requestRecordPermission { allowed in
            DispatchQueue.main.async {
              guard self.generation == token, self.pending != nil else { return }
              guard allowed else { self.finish(nil, "permission"); return }
              self.begin(recognizer, token)
            }
          }
        }
      }
    }.runOnQueue(.main)
    AsyncFunction("cancel") { self.finish(nil, "cancelled") }.runOnQueue(.main)
    OnDestroy { DispatchQueue.main.async { self.finish(nil, "cancelled") } }
  }
  private func begin(_ recognizer: SFSpeechRecognizer, _ token: Int) {
    do {
      guard recognizer.supportsOnDeviceRecognition, recognizer.isAvailable else { finish(nil, "unavailable"); return }
      let session = AVAudioSession.sharedInstance()
      priorCategory = session.category; priorMode = session.mode; priorOptions = session.categoryOptions
      try session.setCategory(.record, mode: .measurement, options: [])
      try session.setActive(true)
      sessionActive = true
      let audio = AVAudioEngine()
      engine = audio
      let req = SFSpeechAudioBufferRecognitionRequest()
      req.requiresOnDeviceRecognition = true
      req.shouldReportPartialResults = true
      request = req
      let node = audio.inputNode
      let format = node.outputFormat(forBus: 0)
      guard format.sampleRate > 0, format.channelCount > 0 else { finish(nil, "unavailable"); return }
      node.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in req.append(buffer) }
      installedTap = true
      audio.prepare()
      try audio.start()
      task = recognizer.recognitionTask(with: req) { result, error in
        DispatchQueue.main.async {
          guard self.generation == token, self.pending != nil else { return }
          if let result = result {
            self.latest = result.bestTranscription.formattedString
            if result.isFinal { self.finish(self.latest, "recognition"); return }
          }
          if error != nil { self.finish(self.latest.isEmpty ? nil : self.latest, "recognition") }
        }
      }
      let work = DispatchWorkItem { [weak self] in
        guard let self = self, self.generation == token else { return }
        self.finish(self.latest.isEmpty ? nil : self.latest, "timeout")
      }
      timeout = work
      DispatchQueue.main.asyncAfter(deadline: .now() + 10, execute: work)
    } catch { finish(nil, "unavailable") }
  }
  private func finish(_ text: String?, _ error: String) {
    let promise = pending
    pending = nil
    generation += 1
    timeout?.cancel(); timeout = nil
    engine?.stop()
    if installedTap { engine?.inputNode.removeTap(onBus: 0); installedTap = false }
    request?.endAudio(); request = nil
    task?.cancel(); task = nil; engine = nil
    if sessionActive { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation); sessionActive = false }
    if let category = priorCategory, let mode = priorMode { try? AVAudioSession.sharedInstance().setCategory(category, mode: mode, options: priorOptions) }
    priorCategory = nil; priorMode = nil
    latest = ""
    if let promise = promise {
      if let text = text, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { promise.resolve(String(text.prefix(120))) }
      else { promise.reject(error, "Voice command unavailable") }
    }
  }
}
