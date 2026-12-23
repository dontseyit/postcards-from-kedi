// Prints the text of the QR code in each picture given, one line per picture, or "-" when none is found. macOS only.
import Foundation
import Vision

for path in CommandLine.arguments.dropFirst() {
  let request = VNDetectBarcodesRequest()
  request.symbologies = [.qr]
  try? VNImageRequestHandler(url: URL(fileURLWithPath: path)).perform([request])
  print(request.results?.first?.payloadStringValue ?? "-")
}
