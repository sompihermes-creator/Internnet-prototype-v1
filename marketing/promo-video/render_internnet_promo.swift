import Foundation
import AVFoundation
import AppKit

let width = 1920
let height = 1080
let fps: Int32 = 30
let duration: Double = 20.0
let totalFrames = Int(duration * Double(fps))

let root = URL(fileURLWithPath: "/Users/martinjostad/Desktop/Internnet/app/internnet-mvp/marketing/promo-video", isDirectory: true)
try? FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
let outputURL = root.appendingPathComponent("internnet_launch_promo_v1.mp4")
try? FileManager.default.removeItem(at: outputURL)

let writer = try AVAssetWriter(outputURL: outputURL, fileType: .mp4)
let settings: [String: Any] = [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width,
    AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: 14_000_000,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel
    ]
]
let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32ARGB),
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height
])
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)

func clamp(_ x: Double, _ a: Double = 0, _ b: Double = 1) -> Double { min(max(x, a), b) }
func smooth(_ x: Double) -> Double { let t = clamp(x); return t * t * (3 - 2 * t) }
func easeOut(_ x: Double) -> Double { 1 - pow(1 - clamp(x), 3) }
func easeInOut(_ x: Double) -> Double { let t = clamp(x); return t < 0.5 ? 4*t*t*t : 1 - pow(-2*t + 2, 3)/2 }
func sceneAlpha(_ t: Double, _ start: Double, _ end: Double, fade: Double = 0.55) -> Double {
    return smooth((t - start) / fade) * smooth((end - t) / fade)
}

func nsColor(_ hex: UInt32, _ alpha: CGFloat = 1) -> NSColor {
    let r = CGFloat((hex >> 16) & 0xff) / 255
    let g = CGFloat((hex >> 8) & 0xff) / 255
    let b = CGFloat(hex & 0xff) / 255
    return NSColor(calibratedRed: r, green: g, blue: b, alpha: alpha)
}

let green = nsColor(0x00C925)
let greenDark = nsColor(0x00AA00)
let white = nsColor(0xFFFFFF)
let softWhite = nsColor(0xDDE5E0)
let black = nsColor(0x030404)
let purple = nsColor(0xA64DFF)
let magenta = nsColor(0xF13ACB)

func font(_ size: CGFloat, _ weight: NSFont.Weight = .regular) -> NSFont {
    if let f = NSFont(name: "Montserrat-Regular", size: size) { return f }
    if let f = NSFont(name: "Montserrat", size: size) { return f }
    return NSFont.systemFont(ofSize: size, weight: weight)
}

func drawText(_ text: String, rect: CGRect, size: CGFloat, color: NSColor, align: NSTextAlignment = .center, weight: NSFont.Weight = .regular, kern: CGFloat = 0, alpha: CGFloat = 1) {
    let style = NSMutableParagraphStyle()
    style.alignment = align
    style.lineSpacing = size * 0.12
    let attrs: [NSAttributedString.Key: Any] = [
        .font: font(size, weight),
        .foregroundColor: color.withAlphaComponent(alpha),
        .paragraphStyle: style,
        .kern: kern
    ]
    NSString(string: text).draw(in: rect, withAttributes: attrs)
}

func drawGlow(_ ctx: CGContext, center: CGPoint, radius: CGFloat, color: NSColor, alpha: CGFloat) {
    let colors = [color.withAlphaComponent(alpha).cgColor, color.withAlphaComponent(alpha * 0.28).cgColor, color.withAlphaComponent(0).cgColor] as CFArray
    let locs: [CGFloat] = [0, 0.45, 1]
    if let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: locs) {
        ctx.drawRadialGradient(gradient, startCenter: center, startRadius: 0, endCenter: center, endRadius: radius, options: [.drawsAfterEndLocation])
    }
}

func roundedPath(_ rect: CGRect, radius: CGFloat) -> CGPath {
    return CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
}

func drawPanel(_ ctx: CGContext, rect: CGRect, radius: CGFloat, alpha: CGFloat, stroke: NSColor = green, lineWidth: CGFloat = 2) {
    ctx.saveGState()
    ctx.addPath(roundedPath(rect, radius: radius))
    ctx.setFillColor(nsColor(0x090C12, alpha).cgColor)
    ctx.fillPath()
    ctx.addPath(roundedPath(rect, radius: radius))
    ctx.setStrokeColor(stroke.withAlphaComponent(alpha * 0.72).cgColor)
    ctx.setLineWidth(lineWidth)
    ctx.strokePath()
    ctx.restoreGState()
}

func drawLogoMark(_ ctx: CGContext, x: CGFloat, y: CGFloat, scale: CGFloat, alpha: CGFloat) {
    ctx.saveGState()
    ctx.translateBy(x: x, y: y)
    ctx.scaleBy(x: scale, y: scale)
    let screen = CGMutablePath()
    screen.move(to: CGPoint(x: 7, y: 35)); screen.addLine(to: CGPoint(x: 145, y: 1)); screen.addLine(to: CGPoint(x: 145, y: 76)); screen.addLine(to: CGPoint(x: 7, y: 112)); screen.closeSubpath()
    let base = CGMutablePath()
    base.move(to: CGPoint(x: 35, y: 124)); base.addLine(to: CGPoint(x: 146, y: 89)); base.addLine(to: CGPoint(x: 185, y: 128)); base.addLine(to: CGPoint(x: 63, y: 149)); base.closeSubpath()
    ctx.addPath(screen); ctx.setFillColor(green.withAlphaComponent(alpha).cgColor); ctx.fillPath()
    ctx.addPath(base); ctx.setFillColor(greenDark.withAlphaComponent(alpha).cgColor); ctx.fillPath()
    ctx.restoreGState()
}

func drawLogo(_ ctx: CGContext, center: CGPoint, scale: CGFloat, alpha: CGFloat, whiteText: Bool = true) {
    let markW: CGFloat = 190 * scale
    let textSize: CGFloat = 108 * scale
    let totalW: CGFloat = markW + 26 * scale + 510 * scale
    let startX = center.x - totalW / 2
    let markY = center.y - 78 * scale
    drawLogoMark(ctx, x: startX, y: markY, scale: scale, alpha: alpha)
    let textColor = whiteText ? white : black
    let textY = center.y - 44 * scale
    drawText("Intern", rect: CGRect(x: startX + markW + 24 * scale, y: textY, width: 285 * scale, height: 120 * scale), size: textSize, color: textColor, align: .left, weight: .regular, kern: -10 * scale, alpha: alpha)
    drawText("net", rect: CGRect(x: startX + markW + 295 * scale, y: textY, width: 180 * scale, height: 120 * scale), size: textSize, color: textColor, align: .left, weight: .regular, kern: -10 * scale, alpha: alpha)
    ctx.saveGState()
    ctx.translateBy(x: startX + markW + 292 * scale, y: center.y - 68 * scale)
    ctx.rotate(by: -0.16)
    let accent = CGRect(x: 0, y: 0, width: 34 * scale, height: 9 * scale)
    ctx.setFillColor(green.withAlphaComponent(alpha).cgColor)
    ctx.fill(accent)
    ctx.restoreGState()
}

func drawCard(_ ctx: CGContext, x: CGFloat, y: CGFloat, w: CGFloat, h: CGFloat, title: String, sub: String, progress: CGFloat, alpha: CGFloat) {
    let rect = CGRect(x: x, y: y, width: w, height: h)
    drawPanel(ctx, rect: rect, radius: 28, alpha: alpha, stroke: green, lineWidth: 1.5)
    drawText(title, rect: CGRect(x: x + 30, y: y + 24, width: w - 60, height: 34), size: 25, color: white, align: .left, alpha: alpha)
    drawText(sub, rect: CGRect(x: x + 30, y: y + 62, width: w - 60, height: 46), size: 17, color: softWhite, align: .left, alpha: alpha * 0.82)
    ctx.setFillColor(nsColor(0x182018, CGFloat(alpha)).cgColor)
    ctx.fill(CGRect(x: x + 30, y: y + h - 35, width: w - 60, height: 8))
    ctx.setFillColor(green.withAlphaComponent(alpha).cgColor)
    ctx.fill(CGRect(x: x + 30, y: y + h - 35, width: (w - 60) * progress, height: 8))
}

func drawBackground(_ ctx: CGContext, t: Double) {
    ctx.setFillColor(black.cgColor)
    ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
    drawGlow(ctx, center: CGPoint(x: 1540 + 90 * sin(t * 0.7), y: 245 + 45 * cos(t * 0.4)), radius: 760, color: purple, alpha: 0.30)
    drawGlow(ctx, center: CGPoint(x: 1690, y: 855 + 55 * sin(t * 0.5)), radius: 680, color: magenta, alpha: 0.19)
    drawGlow(ctx, center: CGPoint(x: 365 + 70 * sin(t * 0.45), y: 820), radius: 620, color: green, alpha: 0.18)
    drawGlow(ctx, center: CGPoint(x: 1040, y: 545), radius: 600, color: nsColor(0x0E2415), alpha: 0.35)

    ctx.saveGState()
    for i in 0..<34 {
        let f = CGFloat(i)
        let x = CGFloat((Int(f * 211) % width)) + CGFloat(sin(t + Double(i)) * 22)
        let y = CGFloat((Int(f * 89) % height)) + CGFloat(cos(t * 0.7 + Double(i)) * 18)
        let a = CGFloat(0.08 + 0.10 * (sin(t * 1.3 + Double(i)) + 1) / 2)
        ctx.setFillColor(white.withAlphaComponent(a).cgColor)
        ctx.fillEllipse(in: CGRect(x: x, y: y, width: 3.2, height: 3.2))
    }
    ctx.restoreGState()
}

func renderFrame(_ ctx: CGContext, t: Double) {
    drawBackground(ctx, t: t)

    // Scene 1: atmosphere + logo reveal
    let a1 = sceneAlpha(t, 0.0, 4.2)
    if a1 > 0.001 {
        let p = easeOut((t - 0.3) / 1.5)
        drawPanel(ctx, rect: CGRect(x: 430, y: 327, width: 1060, height: 360), radius: 56, alpha: CGFloat(a1 * 0.55), stroke: purple, lineWidth: 2)
        drawLogo(ctx, center: CGPoint(x: 960, y: 492), scale: CGFloat(1.18 + 0.04 * (1-p)), alpha: CGFloat(a1 * p), whiteText: true)
        drawText("career operating system", rect: CGRect(x: 0, y: 640, width: width, height: 44), size: 26, color: softWhite, align: .center, kern: 3.5, alpha: CGFloat(a1 * 0.82 * p))
    }

    // Scene 2: problem
    let a2 = sceneAlpha(t, 3.6, 7.2)
    if a2 > 0.001 {
        drawText("Jobbsøking er ikke mangel på annonser.", rect: CGRect(x: 210, y: 330, width: 1500, height: 98), size: 64, color: white, align: .center, weight: .regular, kern: -2, alpha: CGFloat(a2))
        drawText("Det er mangel på retning.", rect: CGRect(x: 210, y: 438, width: 1500, height: 112), size: 86, color: green, align: .center, weight: .regular, kern: -3, alpha: CGFloat(a2))
        drawText("Intern’net gjør ekte stillinger om til en konkret søknadsflyt.", rect: CGRect(x: 330, y: 582, width: 1260, height: 58), size: 31, color: softWhite, align: .center, alpha: CGFloat(a2 * 0.86))
    }

    // Scene 3: product workflow cards
    let a3 = sceneAlpha(t, 6.6, 12.0)
    if a3 > 0.001 {
        drawText("Fra rolle til handling", rect: CGRect(x: 0, y: 124, width: width, height: 76), size: 64, color: white, align: .center, kern: -1.5, alpha: CGFloat(a3))
        let local = clamp((t - 7.0) / 4.0)
        let baseY: CGFloat = 318
        let gap: CGFloat = 30
        let cardW: CGFloat = 390
        let startX: CGFloat = 210
        drawCard(ctx, x: startX, y: baseY, w: cardW, h: 210, title: "1. Finn riktige roller", sub: "Internship, trainee og graduate-funn i én ryddig hub.", progress: CGFloat(smooth(local * 1.25)), alpha: CGFloat(a3))
        drawCard(ctx, x: startX + cardW + gap, y: baseY + 38, w: cardW, h: 210, title: "2. Se match og gap", sub: "Forstå hva du har, hva du mangler og hva du bør gjøre først.", progress: CGFloat(smooth(local * 1.25 - 0.22)), alpha: CGFloat(a3))
        drawCard(ctx, x: startX + (cardW + gap) * 2, y: baseY, w: cardW, h: 210, title: "3. Søk bedre", sub: "CV-vinkling, søknad og intervjutrening mot hver annonse.", progress: CGFloat(smooth(local * 1.25 - 0.42)), alpha: CGFloat(a3))
        ctx.setStrokeColor(green.withAlphaComponent(CGFloat(a3 * 0.38)).cgColor)
        ctx.setLineWidth(2)
        ctx.move(to: CGPoint(x: 600, y: 430)); ctx.addCurve(to: CGPoint(x: 780, y: 445), control1: CGPoint(x: 670, y: 390), control2: CGPoint(x: 710, y: 486)); ctx.strokePath()
        ctx.move(to: CGPoint(x: 1020, y: 445)); ctx.addCurve(to: CGPoint(x: 1200, y: 430), control1: CGPoint(x: 1090, y: 486), control2: CGPoint(x: 1130, y: 390)); ctx.strokePath()
    }

    // Scene 4: campus sprint
    let a4 = sceneAlpha(t, 11.2, 16.0)
    if a4 > 0.001 {
        drawPanel(ctx, rect: CGRect(x: 360, y: 240, width: 1200, height: 536), radius: 54, alpha: CGFloat(a4 * 0.75), stroke: green, lineWidth: 2)
        drawText("Launchpakke", rect: CGRect(x: 0, y: 318, width: width, height: 52), size: 31, color: green, align: .center, kern: 4.0, alpha: CGFloat(a4 * 0.92))
        drawText("Internship Application Sprint", rect: CGRect(x: 260, y: 382, width: 1400, height: 105), size: 76, color: white, align: .center, weight: .regular, kern: -2.2, alpha: CGFloat(a4))
        drawText("Workshop + AI-coach + anonymisert innsikt for campus", rect: CGRect(x: 320, y: 505, width: 1280, height: 58), size: 34, color: softWhite, align: .center, alpha: CGFloat(a4 * 0.86))
        drawText("bygget for studenter som skal søke internship, trainee og graduate", rect: CGRect(x: 320, y: 594, width: 1280, height: 48), size: 25, color: softWhite, align: .center, alpha: CGFloat(a4 * 0.70))
    }

    // Scene 5: final logo + CTA
    let a5 = sceneAlpha(t, 15.1, 20.0, fade: 0.75)
    if a5 > 0.001 {
        drawPanel(ctx, rect: CGRect(x: 390, y: 292, width: 1140, height: 440), radius: 60, alpha: CGFloat(a5 * 0.70), stroke: purple, lineWidth: 2)
        drawLogo(ctx, center: CGPoint(x: 960, y: 456), scale: 1.05, alpha: CGFloat(a5), whiteText: true)
        drawText("Chat deg inn i riktig rolle.", rect: CGRect(x: 0, y: 600, width: width, height: 62), size: 42, color: softWhite, align: .center, weight: .regular, alpha: CGFloat(a5 * 0.90))
        let cta = CGRect(x: 745, y: 702, width: 430, height: 74)
        ctx.addPath(roundedPath(cta, radius: 37))
        ctx.setFillColor(green.withAlphaComponent(CGFloat(a5)).cgColor)
        ctx.fillPath()
        drawText("Bli med på piloten", rect: CGRect(x: cta.minX, y: cta.minY + 18, width: cta.width, height: 40), size: 26, color: black, align: .center, weight: .regular, alpha: CGFloat(a5))
    }
}

func makePixelBuffer() -> CVPixelBuffer {
    var px: CVPixelBuffer?
    let attrs: [String: Any] = [
        kCVPixelBufferCGImageCompatibilityKey as String: true,
        kCVPixelBufferCGBitmapContextCompatibilityKey as String: true,
        kCVPixelBufferWidthKey as String: width,
        kCVPixelBufferHeightKey as String: height,
        kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32ARGB)
    ]
    CVPixelBufferCreate(kCFAllocatorDefault, width, height, kCVPixelFormatType_32ARGB, attrs as CFDictionary, &px)
    return px!
}

for frame in 0..<totalFrames {
    while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.002) }
    autoreleasepool {
        let px = makePixelBuffer()
        CVPixelBufferLockBaseAddress(px, [])
        let base = CVPixelBufferGetBaseAddress(px)!
        let bytesPerRow = CVPixelBufferGetBytesPerRow(px)
        let colorSpace = CGColorSpaceCreateDeviceRGB()
        let bitmapInfo = CGImageAlphaInfo.noneSkipFirst.rawValue
        let ctx = CGContext(data: base, width: width, height: height, bitsPerComponent: 8, bytesPerRow: bytesPerRow, space: colorSpace, bitmapInfo: bitmapInfo)!
        ctx.interpolationQuality = .high
        ctx.setAllowsAntialiasing(true)
        ctx.setShouldAntialias(true)
        let t = Double(frame) / Double(fps)
        renderFrame(ctx, t: t)
        let time = CMTime(value: CMTimeValue(frame), timescale: fps)
        adaptor.append(px, withPresentationTime: time)
        CVPixelBufferUnlockBaseAddress(px, [])
    }
    if frame % 60 == 0 { print("rendered frame \(frame)/\(totalFrames)") }
}

input.markAsFinished()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()

if writer.status == .completed {
    print("DONE: \(outputURL.path)")
} else {
    print("FAILED: \(writer.status.rawValue) \(writer.error?.localizedDescription ?? "unknown error")")
    exit(1)
}
