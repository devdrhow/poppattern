const FEEDBACK_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSdexGLGsgXJeVO9HjKLceuVUddCTk77ZQrO2qqa89ecFWnNgg/viewform";

export function GiveFeedback() {
  return (
    <a className="give-feedback" href={FEEDBACK_FORM_URL} target="_blank" rel="noopener noreferrer">
      Give feedback
    </a>
  );
}
