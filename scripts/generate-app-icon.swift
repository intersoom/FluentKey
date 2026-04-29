#!/usr/bin/env swift

// === FluentKey AppIcon generator ===
// Renders the bilingual "Aa" icon at all macOS AppIcon sizes plus a 1024 master.
// Spec authored by designer; see Task #2 in the team task list.

import AppKit
import CoreGraphics
import Foundation

// === Output paths ===

let scriptURL = URL(fileURLWithPath: CommandLine.arguments[0])
let repoRoot = scriptURL
    .deletingLastPathComponent() // scripts/
    .deletingLastPathComponent() // repo root
let appIconDir = repoRoot.appendingPathComponent("Sources/Resources/Assets.xcassets/AppIcon.appiconset")
let masterPath = repoRoot.appendingPathComponent("Sources/Resources/AppIcon-1024-master.png")

// === Size table ===

struct IconSize {
    let basePoints: Int
    let scale: Int
    var pixelDimension: Int { basePoints * scale }
    var filename: String { "icon_\(basePoints)x\(basePoints)@\(scale)x.png" }
    var sizeString: String { "\(basePoints)x\(basePoints)" }
    var scaleString: String { "\(scale)x" }
}

let iconSizes: [IconSize] = [
    .init(basePoints: 16, scale: 1),
    .init(basePoints: 16, scale: 2),
    .init(basePoints: 32, scale: 1),
    .init(basePoints: 32, scale: 2),
    .init(basePoints: 128, scale: 1),
    .init(basePoints: 128, scale: 2),
    .init(basePoints: 256, scale: 1),
    .init(basePoints: 256, scale: 2),
    .init(basePoints: 512, scale: 1),
    .init(basePoints: 512, scale: 2),
]

// === Squircle path (superellipse, n=5) ===

func squirclePath(in rect: CGRect, exponent n: CGFloat = 5, steps: Int = 720) -> CGPath {
    let path = CGMutablePath()
    let a = rect.width / 2
    let b = rect.height / 2
    let cx = rect.midX
    let cy = rect.midY

    for step in 0...steps {
        let theta = (CGFloat(step) / CGFloat(steps)) * (2 * .pi)
        let cosT = cos(theta)
        let sinT = sin(theta)
        // Signed superellipse parametric form to keep all four quadrants smooth.
        let x = cx + copysign(pow(abs(cosT), 2 / n) * a, cosT)
        let y = cy + copysign(pow(abs(sinT), 2 / n) * b, sinT)
        if step == 0 {
            path.move(to: CGPoint(x: x, y: y))
        } else {
            path.addLine(to: CGPoint(x: x, y: y))
        }
    }
    path.closeSubpath()
    return path
}

// === Font resolution ===

func roundedBoldFont(pointSize: CGFloat) -> NSFont {
    let descriptor = NSFontDescriptor(fontAttributes: [
        .family: "SF Pro Rounded",
    ]).withSymbolicTraits(.bold)

    if let font = NSFont(descriptor: descriptor, size: pointSize) {
        return font
    }

    // Fallback: system font with rounded design + heavy weight.
    let systemDescriptor = NSFont.systemFont(ofSize: pointSize, weight: .heavy)
        .fontDescriptor
        .withDesign(.rounded)
    if let designed = systemDescriptor, let fallback = NSFont(descriptor: designed, size: pointSize) {
        return fallback
    }
    return NSFont.systemFont(ofSize: pointSize, weight: .heavy)
}

// === Heavy/black weight font for simple-mode small sizes ===

func roundedBlackFont(pointSize: CGFloat) -> NSFont {
    let descriptor = NSFontDescriptor(fontAttributes: [
        .family: "SF Pro Rounded",
    ]).withSymbolicTraits(.bold).addingAttributes([
        .traits: [NSFontDescriptor.TraitKey.weight: NSFont.Weight.black.rawValue],
    ])

    if let font = NSFont(descriptor: descriptor, size: pointSize) {
        return font
    }
    let systemDescriptor = NSFont.systemFont(ofSize: pointSize, weight: .black)
        .fontDescriptor
        .withDesign(.rounded)
    if let designed = systemDescriptor, let fallback = NSFont(descriptor: designed, size: pointSize) {
        return fallback
    }
    return NSFont.systemFont(ofSize: pointSize, weight: .black)
}

// === Render a single icon ===
// WHY: small sizes (<=64px) drop the "A" + gloss + inner border because typography and
// fine details collapse below ~32px. Designer-approved branch keeps brand color/curve
// while preserving letterform legibility on Dock 16/32.

func renderIcon(size: CGFloat) -> CGImage {
    let pixelSize = Int(size)
    let isSimpleMode = pixelSize <= 64
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB) ?? CGColorSpaceCreateDeviceRGB()
    let bitmapInfo = CGImageAlphaInfo.premultipliedLast.rawValue

    guard let ctx = CGContext(
        data: nil,
        width: pixelSize,
        height: pixelSize,
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: colorSpace,
        bitmapInfo: bitmapInfo
    ) else {
        fatalError("Failed to create CGContext at size \(size)")
    }

    let canvas = CGRect(x: 0, y: 0, width: size, height: size)
    let inset = size * 0.0977
    let bodyRect = canvas.insetBy(dx: inset, dy: inset)
    let body = squirclePath(in: bodyRect)

    // === 1. Body shadow + squircle fill ===
    ctx.saveGState()
    ctx.setShadow(
        offset: CGSize(width: 0, height: -size * 0.012),
        blur: size * 0.025,
        color: CGColor(red: 0, green: 0, blue: 0, alpha: 0.20)
    )
    ctx.addPath(body)
    ctx.setFillColor(CGColor(red: 0.05, green: 0.07, blue: 0.12, alpha: 1)) // placeholder under gradient
    ctx.fillPath()
    ctx.restoreGState()

    // === 2. Gradient inside squircle ===
    ctx.saveGState()
    ctx.addPath(body)
    ctx.clip()

    let gradientColors = [
        CGColor(red: 107/255, green: 141/255, blue: 235/255, alpha: 1), // cool lavender
        CGColor(red: 51/255, green: 168/255, blue: 158/255, alpha: 1),  // teal
    ] as CFArray
    let locations: [CGFloat] = [0, 1]
    if let gradient = CGGradient(colorsSpace: colorSpace, colors: gradientColors, locations: locations) {
        let start = CGPoint(x: bodyRect.minX, y: bodyRect.maxY) // top-leading
        let end = CGPoint(x: bodyRect.maxX, y: bodyRect.minY)   // bottom-trailing
        ctx.drawLinearGradient(gradient, start: start, end: end, options: [])
    }

    // === 3. Top gloss (skip when <=32 — adds noise at tiny sizes) ===
    if pixelSize > 32 {
        let glossColors = [
            CGColor(red: 1, green: 1, blue: 1, alpha: 0.18),
            CGColor(red: 1, green: 1, blue: 1, alpha: 0),
        ] as CFArray
        if let gloss = CGGradient(colorsSpace: colorSpace, colors: glossColors, locations: [0, 1]) {
            let glossStart = CGPoint(x: bodyRect.midX, y: bodyRect.maxY)
            let glossEnd = CGPoint(x: bodyRect.midX, y: bodyRect.midY + size * 0.05)
            ctx.drawLinearGradient(gloss, start: glossStart, end: glossEnd, options: [])
        }
    }

    // === 4. Reflow curve ===
    let curveStart: CGPoint
    let curveEnd: CGPoint
    let curveControl: CGPoint
    let curveStrokeWidth: CGFloat
    if isSimpleMode {
        curveStart = CGPoint(x: bodyRect.minX + bodyRect.width * 0.18, y: bodyRect.minY + bodyRect.height * 0.36)
        curveEnd = CGPoint(x: bodyRect.maxX - bodyRect.width * 0.18, y: bodyRect.minY + bodyRect.height * 0.40)
        curveControl = CGPoint(x: bodyRect.midX, y: bodyRect.minY + bodyRect.height * 0.30)
        curveStrokeWidth = size * 0.060
    } else {
        curveStart = CGPoint(x: bodyRect.minX + bodyRect.width * 0.24, y: bodyRect.minY + bodyRect.height * 0.32)
        curveEnd = CGPoint(x: bodyRect.maxX - bodyRect.width * 0.20, y: bodyRect.minY + bodyRect.height * 0.46)
        curveControl = CGPoint(x: bodyRect.midX, y: bodyRect.minY + bodyRect.height * 0.22)
        curveStrokeWidth = size * 0.020
    }
    let curve = CGMutablePath()
    curve.move(to: curveStart)
    curve.addQuadCurve(to: curveEnd, control: curveControl)
    ctx.addPath(curve)
    ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.55))
    ctx.setLineWidth(curveStrokeWidth)
    ctx.setLineCap(.round)
    ctx.strokePath()
    ctx.restoreGState()

    // === 5. Letter mark ===
    if isSimpleMode {
        // Simple mode: bold "a" only, no shadow, larger pointSize for legibility.
        let pointSize = bodyRect.height * 0.78
        let font = roundedBlackFont(pointSize: pointSize)
        let attrs: [NSAttributedString.Key: Any] = [
            .font: font,
            .foregroundColor: NSColor(white: 1, alpha: 1.0),
        ]
        let glyph = NSAttributedString(string: "a", attributes: attrs)
        let glyphSize = glyph.size()
        let originX = bodyRect.midX - glyphSize.width / 2
        let originY = bodyRect.midY - glyphSize.height / 2 - size * 0.010

        let nsContext = NSGraphicsContext(cgContext: ctx, flipped: false)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = nsContext
        glyph.draw(at: CGPoint(x: originX, y: originY))
        NSGraphicsContext.restoreGraphicsState()
    } else {
        // Full mode: bilingual "Aa" with muted A + bright a + drop shadow.
        let pointSize = bodyRect.height * 0.62
        let font = roundedBoldFont(pointSize: pointSize)
        let spacing = size * 0.018

        let aUpperAttrs: [NSAttributedString.Key: Any] = [
            .font: font,
            .foregroundColor: NSColor(white: 1, alpha: 0.30),
        ]
        let aLowerAttrs: [NSAttributedString.Key: Any] = [
            .font: font,
            .foregroundColor: NSColor(white: 1, alpha: 1.0),
        ]
        let upper = NSAttributedString(string: "A", attributes: aUpperAttrs)
        let lower = NSAttributedString(string: "a", attributes: aLowerAttrs)
        let upperSize = upper.size()
        let lowerSize = lower.size()
        let totalWidth = upperSize.width + spacing + lowerSize.width
        let maxHeight = max(upperSize.height, lowerSize.height)

        let originX = bodyRect.midX - totalWidth / 2
        let originY = bodyRect.midY - maxHeight / 2 - size * 0.012
        let upperOrigin = CGPoint(x: originX, y: originY)
        let lowerOrigin = CGPoint(x: originX + upperSize.width + spacing, y: originY - size * 0.005)

        // Use NSGraphicsContext (non-flipped) so AppKit text renders with normal baseline.
        let nsContext = NSGraphicsContext(cgContext: ctx, flipped: false)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = nsContext

        // Draw "a" first with shadow ON, then "A" with shadow OFF (avoid double-shadow bleed).
        let lowerShadow = NSShadow()
        lowerShadow.shadowOffset = NSSize(width: 0, height: -size * 0.004)
        lowerShadow.shadowBlurRadius = size * 0.012
        lowerShadow.shadowColor = NSColor(white: 0, alpha: 0.22)
        lowerShadow.set()
        lower.draw(at: lowerOrigin)

        NSShadow().set() // clear shadow
        upper.draw(at: upperOrigin)

        NSGraphicsContext.restoreGraphicsState()
    }

    // === 6. Inner border (skip in simple mode — 1px feels heavy at <=64px) ===
    if !isSimpleMode {
        ctx.saveGState()
        ctx.addPath(body)
        ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.10))
        ctx.setLineWidth(max(1, size * 0.0018))
        ctx.strokePath()
        ctx.restoreGState()
    }

    guard let image = ctx.makeImage() else {
        fatalError("Failed to make image at size \(size)")
    }
    return image
}

// === PNG writer ===

func writePNG(image: CGImage, to url: URL) {
    let rep = NSBitmapImageRep(cgImage: image)
    guard let data = rep.representation(using: .png, properties: [:]) else {
        fatalError("Failed to encode PNG for \(url.path)")
    }
    do {
        try data.write(to: url)
    } catch {
        fatalError("Failed to write \(url.path): \(error)")
    }
}

// === Contents.json ===

func contentsJSON(for sizes: [IconSize]) -> String {
    var entries: [String] = []
    for s in sizes {
        let entry = """
            {
              "size" : "\(s.sizeString)",
              "idiom" : "mac",
              "filename" : "\(s.filename)",
              "scale" : "\(s.scaleString)"
            }
        """
        entries.append(entry)
    }
    let images = entries.joined(separator: ",\n")
    return """
    {
      "images" : [
    \(images)
      ],
      "info" : {
        "version" : 1,
        "author" : "xcode"
      }
    }
    """
}

// === Main ===

let fm = FileManager.default
try? fm.createDirectory(at: appIconDir, withIntermediateDirectories: true)
try? fm.createDirectory(at: masterPath.deletingLastPathComponent(), withIntermediateDirectories: true)

print("Rendering 1024 master...")
let master = renderIcon(size: 1024)
writePNG(image: master, to: masterPath)
print("  -> \(masterPath.path)")

print("Rendering AppIcon sizes...")
for s in iconSizes {
    let image = renderIcon(size: CGFloat(s.pixelDimension))
    let outURL = appIconDir.appendingPathComponent(s.filename)
    writePNG(image: image, to: outURL)
    print("  -> \(s.filename) (\(s.pixelDimension)px)")
}

print("Writing Contents.json...")
let contents = contentsJSON(for: iconSizes)
let contentsURL = appIconDir.appendingPathComponent("Contents.json")
try contents.write(to: contentsURL, atomically: true, encoding: .utf8)
print("  -> \(contentsURL.path)")

print("Done.")
