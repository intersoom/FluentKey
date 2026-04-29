#!/usr/bin/env swift

// === FluentKey AppIcon generator ===
// Rasterizes design/AppIcon-v2.svg to all macOS AppIcon sizes plus a 1024 master.
// SVG already contains the squircle base + glyph + sheen; this script only
// rasterizes at multiple sizes and writes Contents.json.
//
// Future icon swaps: replace the SVG at SOURCE_SVG and re-run.

import AppKit
import CoreGraphics
import Foundation

// === Output paths ===

let scriptURL = URL(fileURLWithPath: CommandLine.arguments[0])
let repoRoot = scriptURL
    .deletingLastPathComponent() // scripts/
    .deletingLastPathComponent() // repo root
let sourceSVG = repoRoot.appendingPathComponent("design/AppIcon-v2.svg")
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

// === SVG → CGImage rasterizer ===
// WHY: NSImage on macOS 14+ loads SVG natively. We render the source at the
// requested pixel size by drawing into an offscreen bitmap rep — this gives
// per-size rasterization rather than scaling a single bitmap, preserving
// gradients/shadows at every Dock size.

func rasterizeSVG(at url: URL, size: CGFloat) -> CGImage {
    guard let image = NSImage(contentsOf: url) else {
        fatalError("Failed to load SVG at \(url.path)")
    }
    let pixelSize = Int(size)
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

    let rect = CGRect(x: 0, y: 0, width: size, height: size)
    let nsContext = NSGraphicsContext(cgContext: ctx, flipped: false)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = nsContext
    image.draw(in: rect, from: .zero, operation: .copy, fraction: 1.0,
               respectFlipped: true, hints: [.interpolation: NSImageInterpolation.high])
    NSGraphicsContext.restoreGraphicsState()

    guard let cgImage = ctx.makeImage() else {
        fatalError("Failed to make image at size \(size)")
    }
    return cgImage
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
guard fm.fileExists(atPath: sourceSVG.path) else {
    fatalError("Source SVG not found at \(sourceSVG.path)")
}
try? fm.createDirectory(at: appIconDir, withIntermediateDirectories: true)
try? fm.createDirectory(at: masterPath.deletingLastPathComponent(), withIntermediateDirectories: true)

print("Source: \(sourceSVG.path)")
print("Rendering 1024 master...")
let master = rasterizeSVG(at: sourceSVG, size: 1024)
writePNG(image: master, to: masterPath)
print("  -> \(masterPath.path)")

print("Rendering AppIcon sizes...")
for s in iconSizes {
    let image = rasterizeSVG(at: sourceSVG, size: CGFloat(s.pixelDimension))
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
