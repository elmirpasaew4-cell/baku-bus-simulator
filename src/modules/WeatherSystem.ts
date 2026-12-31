import * as THREE from 'three';
import type { GraphicsQuality, TimeOfDayPreset, WeatherType } from '../types/simulator';

export class WeatherSystem {
  private scene: THREE.Scene;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rainPoints: THREE.Points;
  private rainVelocities: Float32Array;
  private weather: WeatherType = 'clear';
  private timePreset: TimeOfDayPreset = 'day';
  private timeHours = 13.5; // 0..24
  private autoCycle = false;

  constructor(scene: THREE.Scene, quality: GraphicsQuality = 'high') {
    this.scene = scene;

    this.hemiLight = new THREE.HemisphereLight(0xbbe1fa, 0x6b604e, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    this.sunLight.position.set(160, 260, 120);
    this.sunLight.castShadow = quality !== 'mobile';
    const shadowSize = quality === 'ultra' ? 2048 : quality === 'high' ? 1024 : 512;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 700;
    const d = 140;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // 3D Rain Particle Cloud
    const count = quality === 'mobile' ? 900 : 2400;
    const positions = new Float32Array(count * 3);
    this.rainVelocities = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 42;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
      this.rainVelocities[i] = 24 + Math.random() * 14;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xcbe8ff,
      size: 0.24,
      transparent: true,
      opacity: 0.65,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    this.applyAtmosphere();
  }

  setWeather(weather: WeatherType): void {
    this.weather = weather;
    this.rainPoints.visible = weather === 'rain';
    this.applyAtmosphere();
  }

  getWeather(): WeatherType {
    return this.weather;
  }

  setTimePreset(preset: TimeOfDayPreset): void {
    this.timePreset = preset;
    if (preset === 'dawn') this.timeHours = 6.5;
    else if (preset === 'day') this.timeHours = 13.5;
    else if (preset === 'sunset') this.timeHours = 18.8;
    else this.timeHours = 22.5;
    this.applyAtmosphere();
  }

  getTimePreset(): TimeOfDayPreset {
    return this.timePreset;
  }

  getTimeHours(): number {
    return this.timeHours;
  }

  setAutoCycle(enabled: boolean): void {
    this.autoCycle = enabled;
  }

  getNightFactor(): number {
    // 0 at midday, 1 at deep night
    if (this.timeHours >= 8 && this.timeHours <= 17.5) return 0;
    if (this.timeHours >= 20.5 || this.timeHours <= 5.5) return 1;
    if (this.timeHours > 17.5 && this.timeHours < 20.5) {
      return (this.timeHours - 17.5) / 3.0;
    }
    return 1 - (this.timeHours - 5.5) / 2.5;
  }

  getRoadWetness(): number {
    return this.weather === 'rain' ? 0.92 : this.weather === 'cloudy' ? 0.18 : 0.0;
  }

  getRoadGrip(): number {
    return this.weather === 'rain' ? 0.72 : 1.0;
  }

  private applyAtmosphere(): void {
    const night = this.getNightFactor();
    const isSunsetOrDawn =
      (this.timeHours > 5.5 && this.timeHours < 8.2) || (this.timeHours > 17.3 && this.timeHours < 20.2);

    const skyDay = new THREE.Color(
      this.weather === 'clear' ? 0x67b5e8 : this.weather === 'rain' ? 0x4b5c6b : 0x8ea1b2
    );
    const skyWarm = new THREE.Color(0xd97a54);
    const skyNight = new THREE.Color(0x071121);

    const finalSky = skyDay.clone();
    if (isSunsetOrDawn) finalSky.lerp(skyWarm, 0.58);
    finalSky.lerp(skyNight, night);

    this.scene.background = finalSky;
    const fogDensity =
      this.weather === 'fog'
        ? 0.0042
        : this.weather === 'rain'
          ? 0.0019
          : this.weather === 'cloudy'
            ? 0.00095
            : 0.00055;
    this.scene.fog = new THREE.FogExp2(finalSky.getHex(), fogDensity);

    // Sun angle & lighting intensity
    const sunElev = Math.max(0.08, Math.sin(((this.timeHours - 6) / 12) * Math.PI));
    const sunIntensity =
      (1 - night * 0.88) *
      (this.weather === 'clear' ? 1.95 : this.weather === 'cloudy' ? 1.1 : 0.78);
    this.sunLight.intensity = sunIntensity;
    this.sunLight.color.setHex(isSunsetOrDawn ? 0xffb36b : night > 0.6 ? 0x8fb4ff : 0xfff8eb);

    this.hemiLight.intensity = 0.28 + (1 - night) * 0.68;
    this.hemiLight.color.copy(finalSky);
    this.hemiLight.groundColor.setHex(night > 0.5 ? 0x111827 : 0x706351);

    // Store sun elev in y offset for update tracking
    this.sunLight.userData.sunElev = sunElev;
  }

  update(dt: number, focusX: number, focusZ: number): void {
    if (this.autoCycle) {
      this.timeHours = (this.timeHours + dt * 0.08) % 24;
      this.applyAtmosphere();
    }

    // Keep shadow frustum centered around the player's bus
    const elev = (this.sunLight.userData.sunElev as number) ?? 0.7;
    this.sunLight.position.set(focusX + 120, 60 + elev * 220, focusZ + 90);
    this.sunLight.target.position.set(focusX, 0, focusZ);
    this.sunLight.target.updateMatrixWorld();

    // Update 3D Rain drops around player bus
    if (this.weather === 'rain') {
      this.rainPoints.position.set(focusX, 0, focusZ);
      const attr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < this.rainVelocities.length; i++) {
        arr[i * 3 + 1] -= this.rainVelocities[i] * dt;
        if (arr[i * 3 + 1] < 0) {
          arr[i * 3 + 1] = 36 + Math.random() * 8;
        }
      }
      attr.needsUpdate = true;
    }
  }
}
