plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "az.bakubus.simulator"
    compileSdk = 35

    defaultConfig {
        applicationId = "az.bakubus.simulator"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0-ultimate"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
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
    }
}

dependencies {
    // Pure Android SDK WebView + WebGL 2.0 host — zero external library bloat
}
