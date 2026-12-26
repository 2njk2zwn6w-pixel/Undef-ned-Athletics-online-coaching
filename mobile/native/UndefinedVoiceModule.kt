package app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Deliberately uses only the on-device recognizer. No online fallback or recordings.
class UndefinedVoiceModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private var recognizer: SpeechRecognizer? = null
  private var pending: Promise? = null
  private var timeout: Runnable? = null

  override fun definition() = ModuleDefinition {
    Name("UndefinedVoice")
    AsyncFunction("available") { locale: String ->
      val context = appContext.reactContext
      context != null && locale in listOf("tr-TR", "en-US") && Build.VERSION.SDK_INT >= 31 &&
        SpeechRecognizer.isOnDeviceRecognitionAvailable(context)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("recognize") { locale: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null || locale !in listOf("tr-TR", "en-US") || Build.VERSION.SDK_INT < 31 ||
        !SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
        promise.reject("unavailable", "On-device recognition unavailable", null)
        return@AsyncFunction
      }
      if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
        promise.reject("permission", "Microphone permission denied", null)
        return@AsyncFunction
      }
      if (pending != null) {
        promise.reject("busy", "Recognition already active", null)
        return@AsyncFunction
      }
      pending = promise
      try {
        val instance = SpeechRecognizer.createOnDeviceSpeechRecognizer(context)
        recognizer = instance
        instance.setRecognitionListener(object : RecognitionListener {
          override fun onReadyForSpeech(params: Bundle?) {}
          override fun onBeginningOfSpeech() {}
          override fun onRmsChanged(rmsdB: Float) {}
          override fun onBufferReceived(buffer: ByteArray?) {}
          override fun onEndOfSpeech() {}
          override fun onError(error: Int) { if (recognizer === instance) finish(null, "recognition") }
          override fun onResults(results: Bundle?) {
            if (recognizer === instance) finish(results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull(), "recognition")
          }
          override fun onPartialResults(partialResults: Bundle?) {}
          override fun onEvent(eventType: Int, params: Bundle?) {}
        })
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
          .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
          .putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
          .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
          .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
          .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        val stop = Runnable { if (recognizer === instance) finish(null, "timeout") }
        timeout = stop
        main.postDelayed(stop, 10000)
        instance.startListening(intent)
      } catch (_: Exception) { finish(null, "unavailable") }
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("cancel") { finish(null, "cancelled") }.runOnQueue(Queues.MAIN)
    OnDestroy { main.post { finish(null, "cancelled") } }
  }
  private fun finish(text: String?, error: String) {
    val promise = pending
    pending = null
    timeout?.let { main.removeCallbacks(it) }
    timeout = null
    val current = recognizer
    recognizer = null
    try { current?.cancel() } catch (_: Exception) {}
    try { current?.destroy() } catch (_: Exception) {}
    if (promise != null) {
      if (!text.isNullOrBlank()) promise.resolve(text.take(120))
      else promise.reject(error, "Voice command unavailable", null)
    }
  }
}
