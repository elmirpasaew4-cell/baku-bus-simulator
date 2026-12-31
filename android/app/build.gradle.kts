plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "az.bakubus.simulator"
    compileSdk = 35

    defaultConfig {
        applicationId = "az.bakubus.simulator"
        minSdk = 24
        targetSdk = 34
        versionCode = 2
        versionName = "1.0.1-ultimate"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isDebuggable = false
        }
        debug {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }

    kotlinOptions {
        jvmTarget = "21"
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}

dependencies {
    // Pure Android SDK WebView + WebGL 2.0 host — zero external library bloat
}
