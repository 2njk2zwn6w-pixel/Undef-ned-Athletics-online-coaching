// Staging data inventory for the app's own known coaching functionality.
// Review the complete production data flows, purposes, SDKs and store forms before distribution.
const functionalTypes = [
  "Name", "EmailAddress", "UserID", "Health", "Fitness",
  "PhotosorVideos", "EmailsOrTextMessages", "OtherUserContent", "GameplayContent"
];
module.exports = {
  NSPrivacyTracking: false,
  NSPrivacyTrackingDomains: [],
  NSPrivacyCollectedDataTypes: functionalTypes.map(type => ({
    NSPrivacyCollectedDataType: "NSPrivacyCollectedDataType" + type,
    NSPrivacyCollectedDataTypeLinked: true,
    NSPrivacyCollectedDataTypeTracking: false,
    NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"]
  }))
};
