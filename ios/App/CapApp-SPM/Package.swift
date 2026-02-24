// swift-tools-version: 5.9
import PackageDescription

// DO NOT MODIFY THIS FILE - managed by Capacitor CLI commands
let package = Package(
    name: "CapApp-SPM",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "CapApp-SPM",
            targets: ["CapApp-SPM"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", exact: "8.0.0"),
<<<<<<< HEAD
        .package(name: "CapacitorStatusBar", path: "..\..\..\node_modules\@capacitor\status-bar"),
        .package(name: "CordovaSqliteStorage", path: "../../capacitor-cordova-ios-plugins/sources/CordovaSqliteStorage")
=======
        .package(name: "CapacitorStatusBar", path: "../../../node_modules/@capacitor/status-bar")
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
    ],
    targets: [
        .target(
            name: "CapApp-SPM",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm"),
<<<<<<< HEAD
                .product(name: "CapacitorStatusBar", package: "CapacitorStatusBar"),
                .product(name: "CordovaSqliteStorage", package: "CordovaSqliteStorage")
=======
                .product(name: "CapacitorStatusBar", package: "CapacitorStatusBar")
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
            ]
        )
    ]
)
