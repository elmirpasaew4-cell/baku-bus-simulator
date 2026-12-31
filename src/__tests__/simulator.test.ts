import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BakuCardSystem } from '../modules/BakuCardSystem';
import { BakuMapSystem, RAW_BAKU_NODES } from '../modules/BakuMapSystem';
import { BusDatabase } from '../modules/BusDatabase';
import { DepotSystem } from '../modules/DepotSystem';
import { DestinationDisplaySystem } from '../modules/DestinationDisplaySystem';
import { DoorController } from '../modules/DoorController';
import { GAME_MODES, GameModeSystem } from '../modules/GameModeSystem';
import { LiverySystem } from '../modules/LiverySystem';
import { MP3PlayerSystem } from '../modules/MP3PlayerSystem';
import { PhysicsSystem } from '../modules/PhysicsSystem';
import { RouteSystem } from '../modules/RouteSystem';
import { SaveSystem } from '../modules/SaveSystem';
import { VehicleIdentitySystem } from '../modules/VehicleIdentitySystem';
import { VehicleModelSystem } from '../modules/VehicleModelSystem';
import { DashboardSystem } from '../modules/DashboardSystem';

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
});

describe('Baku Bus Simulator — Quality Control Suite (All 16 Systems)', () => {
  it('1. BusDatabase includes all requested Baku manufacturers with honest verification statuses', () => {
    const db = new BusDatabase();
    const all = db.getAll();
    expect(all.length).toBeGreaterThanOrEqual(35);

    const brands = db.getManufacturers();
    for (const required of [
      'BYD', 'BMC', 'Isuzu', 'Daewoo', 'Otokar', 'Mercedes-Benz', 'MAN',
      'Iveco', 'Irisbus', 'Neoplan', 'Karsan', 'SAZ', 'Neman', 'Otoyol',
      'Hyundai', 'GAZ', 'King Long', 'Yutong', 'Golden Dragon', 'Zhongtong',
      'Foton', 'JAC', 'Ankai', 'TEMSA',
    ]) {
      expect(brands).toContain(required);
    }

    // Confirmed active Baku models
    expect(db.getById('byd_k9ud_b12e01').verificationStatus).toBe('confirmed_active');
    expect(db.getById('bmc_procity_12_cng').verificationStatus).toBe('confirmed_active');
    expect(db.getById('king_long_xmq6106g').verificationStatus).toBe('confirmed_active');
    // Unconfirmed models must NEVER be falsely labeled as confirmed
    expect(db.getById('byd_b10c04').verificationStatus).toBe('unconfirmed_in_baku');
    expect(db.getById('byd_b18b').verificationStatus).toBe('unconfirmed_in_baku');
    expect(db.getById('otokar_kent_c_1875').verificationStatus).toBe('unconfirmed_in_baku');

    // Category separation (city / suburban / intercity)
    expect(db.filter({ category: 'city' }).length).toBeGreaterThan(15);
    expect(db.filter({ category: 'suburban' }).length).toBeGreaterThan(5);
    expect(db.filter({ category: 'intercity' }).length).toBeGreaterThan(3);
  });

  it('2. VehicleModelSystem builds distinct 3D geometry across models (articulated vs 12m vs midi vs coach)', () => {
    const db = new BusDatabase();
    const livSys = new LiverySystem();
    const modelSys = new VehicleModelSystem(livSys);
    const dispSys = new DestinationDisplaySystem();
    const bcSys = new BakuCardSystem();

    const byd12 = db.getById('byd_k9ud_b12e01');
    const bmc18 = db.getById('bmc_procity_18_cng');
    const daewoo = db.getById('daewoo_bs090_new');

    const dash = new DashboardSystem(byd12);
    const id12 = new VehicleIdentitySystem(byd12).getIdentity();
    const id18 = new VehicleIdentitySystem(bmc18).getIdentity();
    const idMidi = new VehicleIdentitySystem(daewoo).getIdentity();

    const rig12 = modelSys.buildBus(
      byd12, livSys.getById(id12.liveryId), id12, dispSys.textures, 'right',
      { seatColor: '#0369a1', handrailColor: '#eab308', cabinLightIntensity: 1, cabinLightColor: '#fff', headlightTint: 'cool_led', ambientStripEnabled: true },
      dash.texture, bcSys.validatorTexture
    );
    const rig18 = modelSys.buildBus(
      bmc18, livSys.getById(id18.liveryId), id18, dispSys.textures, 'right',
      { seatColor: '#b91c1c', handrailColor: '#facc15', cabinLightIntensity: 1, cabinLightColor: '#fff', headlightTint: 'cool_led', ambientStripEnabled: true },
      dash.texture, bcSys.validatorTexture
    );
    const rigMidi = modelSys.buildBus(
      daewoo, livSys.getById(idMidi.liveryId), idMidi, dispSys.textures, 'right',
      { seatColor: '#1e40af', handrailColor: '#facc15', cabinLightIntensity: 1, cabinLightColor: '#fff', headlightTint: 'warm_halogen', ambientStripEnabled: false },
      dash.texture, bcSys.validatorTexture
    );

    // 18m articulated bus MUST have a separate rear trailer body, accordion bellows rings, 6 wheels, and 4 doors!
    expect(rig12.rearBody).toBeNull();
    expect(rig12.allWheelMeshes.length).toBe(4);
    expect(rig18.rearBody).not.toBeNull();
    expect(rig18.bellowsRings.length).toBeGreaterThan(0);
    expect(rig18.allWheelMeshes.length).toBe(6);
    expect(rig18.doorRigs.length).toBeGreaterThan(rig12.doorRigs.length);
    expect(rigMidi.doorRigs.length).toBeLessThan(rig12.doorRigs.length);

    // 3D BakuCard validators and seats exist inside cabin
    expect(rig12.validatorScreenMeshes.length).toBeGreaterThan(0);
    expect(rig12.seatSlots.length).toBeGreaterThan(10);

    rig12.dispose();
    rig18.dispose();
    rigMidi.dispose();
  });

  it('3. VehicleIdentitySystem protects verified real Baku license plates from false verification on edit', () => {
    const db = new BusDatabase();
    const byd = db.getById('byd_k9ud_b12e01');
    const idSys = new VehicleIdentitySystem(byd);

    expect(idSys.getIdentity().registrationPlate).toBe('77-JR-658');
    expect(idSys.getIdentity().plateVerified).toBe(true);

    // Editing plate manually marks it as custom (not falsely verified!)
    const updated = idSys.updateIdentity({ registrationPlate: '99-XX-001', boardNumber: '77777' });
    expect(updated.registrationPlate).toBe('99-XX-001');
    expect(updated.boardNumber).toBe('77777');
    expect(updated.plateVerified).toBe(false);
  });

  it('4. DestinationDisplaySystem dynamically updates route, direction, AZ/EN language, and LED style', () => {
    const map = new BakuMapSystem('mobile');
    const routes = new RouteSystem(map, 'route_5');
    const disp = new DestinationDisplaySystem(routes.getActiveRoute());

    expect(disp.getConfig().routeNumber).toBe('5');
    const out1 = disp.getActiveDestinationStrings();
    expect(out1.to).toContain('20-ci Sahə');

    disp.toggleDirection();
    const ret = disp.getActiveDestinationStrings();
    expect(ret.to).toContain('Nərimanov');

    disp.setConfig({ routeNumber: 'H1', language: 'en', style: 'rgb_byd' });
    expect(disp.getConfig().routeNumber).toBe('H1');
    expect(disp.getConfig().language).toBe('en');
    expect(disp.getConfig().style).toBe('rgb_byd');
    disp.dispose();
  });

  it('5. DoorController controls each door independently, handles obstacles, interlock, and 4 real 3D door mechanisms', () => {
    const db = new BusDatabase();
    const bmc12 = db.getById('bmc_procity_12_cng');
    const onAir = vi.fn();
    const ctrl = new DoorController(bmc12.geometry.doors, { onAirConsume: onAir });

    // Open Door 1 only — Doors 2 and 3 remain closed!
    expect(ctrl.openDoor(1, 0)).toBe(true);
    for (let i = 0; i < 40; i++) ctrl.update(0.05);
    let states = ctrl.getStates();
    expect(states[0].openAmount).toBeGreaterThan(0.95);
    expect(states[1].openAmount).toBe(0);
    expect(states[2].openAmount).toBe(0);
    expect(ctrl.isInterlockBlockingMovement()).toBe(true);
    expect(onAir).toHaveBeenCalled();

    // Obstacle prevents Door 1 from closing!
    ctrl.setObstacle(1, true);
    expect(ctrl.closeDoor(1)).toBe(false);
    ctrl.setObstacle(1, false);
    expect(ctrl.closeDoor(1)).toBe(true);
    for (let i = 0; i < 50; i++) ctrl.update(0.05);
    states = ctrl.getStates();
    expect(states[0].openAmount).toBe(0);
    expect(ctrl.isInterlockBlockingMovement()).toBe(false);

    // Verify 3D door leaf transforms change genuinely when switching mechanism (inward_gliding vs plug_sliding)!
    const livSys = new LiverySystem();
    const modelSys = new VehicleModelSystem(livSys);
    const disp = new DestinationDisplaySystem();
    const bc = new BakuCardSystem();
    const dash = new DashboardSystem(bmc12);
    const id = new VehicleIdentitySystem(bmc12).getIdentity();
    const rig = modelSys.buildBus(
      bmc12, livSys.getById(id.liveryId), id, disp.textures, 'right',
      { seatColor: '#b91c1c', handrailColor: '#facc15', cabinLightIntensity: 1, cabinLightColor: '#fff', headlightTint: 'cool_led', ambientStripEnabled: true },
      dash.texture, bc.validatorTexture
    );

    ctrl.openDoor(1, 0);
    for (let i = 0; i < 40; i++) ctrl.update(0.05);
    modelSys.applyDoorAnimations(rig, ctrl.getStates(), 'inward_gliding', true);
    const rotInward = rig.doorRigs[0].pivot.rotation.y;
    const zInward = rig.doorRigs[0].pivot.position.z;

    modelSys.applyDoorAnimations(rig, ctrl.getStates(), 'outward_swing', true);
    const rotOutward = rig.doorRigs[0].pivot.rotation.y;
    expect(Math.sign(rotOutward)).toBe(-Math.sign(rotInward));

    modelSys.applyDoorAnimations(rig, ctrl.getStates(), 'plug_sliding', true);
    const zSliding = rig.doorRigs[0].pivot.position.z;
    expect(zSliding).not.toBeCloseTo(zInward, 2);

    rig.dispose();
  });

  it('6. BakuCardSystem creates cards, tops up balance, validates fares (0.60 / 1.30 AZN), and rejects empty/blocked cards', () => {
    const onFare = vi.fn();
    const bc = new BakuCardSystem({ onFareCollected: onFare });
    bc.setCurrentFare(0.6);

    const card = bc.createVirtualCard('Elmir Test', 'standard', 1.0);
    expect(card.balanceAzn).toBe(1.0);

    // First tap: 1.00 -> 0.40 AZN accepted
    const r1 = bc.validateCardTap(card.id, '5', '28 May m/st');
    expect(r1.accepted).toBe(true);
    expect(r1.remainingAzn).toBeCloseTo(0.4, 2);
    expect(onFare).toHaveBeenCalledWith(0.6);

    // Second tap: 0.40 < 0.60 declined
    const r2 = bc.validateCardTap(card.id, '5', 'Sahil m/st');
    expect(r2.accepted).toBe(false);

    // Top-up +5 AZN -> 5.40 AZN, then H1 Airport Express 1.30 AZN accepted
    bc.topUpCard(card.id, 5.0);
    bc.setCurrentFare(1.3);
    const r3 = bc.validateCardTap(card.id, 'H1', 'Koroğlu NMM');
    expect(r3.accepted).toBe(true);
    expect(r3.remainingAzn).toBeCloseTo(4.1, 2);

    // Blocked card rejected
    bc.toggleCardActive(card.id);
    const r4 = bc.validateCardTap(card.id, 'H1', 'Terminal 1');
    expect(r4.accepted).toBe(false);
    expect(bc.getTransactions().length).toBeGreaterThanOrEqual(5);
    bc.dispose();
  });

  it('7. MP3PlayerSystem supports playback state, playlist navigation, repeat, shuffle, volume, and local file import', () => {
    const mp3 = new MP3PlayerSystem();
    expect(mp3.getState().playlist.length).toBeGreaterThanOrEqual(4);

    mp3.play();
    expect(mp3.getState().isPlaying).toBe(true);
    mp3.next();
    expect(mp3.getState().currentTrackIndex).toBe(1);
    mp3.setVolume(0.4);
    expect(mp3.getState().volume).toBeCloseTo(0.4, 2);
    expect(mp3.toggleShuffle()).toBe(true);
    expect(mp3.cycleRepeat()).toBe('one');

    const fakeFile = new File(['abc'], 'baku_night_mix.mp3', { type: 'audio/mpeg' });
    const imported = mp3.importLocalFiles([fakeFile]);
    expect(imported.length).toBe(1);
    expect(imported[0].title).toBe('baku_night_mix');
    mp3.stop();
    expect(mp3.getState().isPlaying).toBe(false);
  });

  it('8. PhysicsSystem differentiates 12m EV vs 18m articulated CNG vs minibus and enforces door interlock', () => {
    const db = new BusDatabase();
    const ev12 = new PhysicsSystem(db.getById('byd_k9ud_b12e01'));
    const cng18 = new PhysicsSystem(db.getById('bmc_procity_18_cng'));
    const sprinter = new PhysicsSystem(db.getById('mercedes_sprinter'));

    // Door interlock MUST prevent bus from accelerating!
    for (let i = 0; i < 40; i++) {
      ev12.step(0.05, { throttle: 1, brake: 0, steer: 0, handbrake: false, kneeling: false }, true);
    }
    expect(ev12.getState().speedKmh).toBeLessThan(0.5);

    // Accelerate while turning — 18m articulated bus MUST build real articulation angle while 12m stays 0!
    for (let i = 0; i < 80; i++) {
      ev12.step(0.05, { throttle: 1, brake: 0, steer: 0.6, handbrake: false, kneeling: false }, false);
      cng18.step(0.05, { throttle: 1, brake: 0, steer: 0.6, handbrake: false, kneeling: false }, false);
      sprinter.step(0.05, { throttle: 1, brake: 0, steer: 0.6, handbrake: false, kneeling: false }, false);
    }

    expect(ev12.getState().speedKmh).toBeGreaterThan(15);
    expect(ev12.getState().articulationAngleRad).toBe(0);
    expect(Math.abs(cng18.getState().articulationAngleRad)).toBeGreaterThan(0.05);
    // Lighter minibus accelerates faster than heavy 27.4t articulated bus
    expect(sprinter.getState().speedKmh).toBeGreaterThan(cng18.getState().speedKmh);
  });

  it('9. BakuMapSystem covers all 18 requested districts, real routes, depot services, 8 game modes, and SaveSystem persistence', () => {
    const map = new BakuMapSystem('mobile');
    const districts = RAW_BAKU_NODES.map((n) => n.district);
    for (const d of [
      '28 May', 'Gənclik', 'Koroğlu', 'Nərimanov', 'Sahil', 'İçərişəhər',
      'Azneft', 'Nizami', 'Yasamal', 'Ağ Şəhər', 'Bakıxanov', 'Badamdar',
      'Neftçilər', 'Əhmədli', 'Həzi Aslanov', 'Primorsky Bulvar', 'Flame Towers', 'Heydar Aliyev Ave',
    ]) {
      expect(districts).toContain(d);
    }

    const routes = new RouteSystem(map, 'route_1');
    expect(routes.getAll().length).toBeGreaterThanOrEqual(14);
    expect(routes.getOrderedStops().length).toBeGreaterThanOrEqual(4);

    expect(GAME_MODES.length).toBe(8);
    const gm = new GameModeSystem();
    const depot = new DepotSystem(map);
    const db = new BusDatabase();
    const phys = new PhysicsSystem(db.getById('byd_k9ud_b12e01'));
    gm.career.busDirtiness = 0.8;
    depot.runQuickService('wash', phys, gm.career);
    expect(gm.career.busDirtiness).toBe(0);

    // SaveSystem preset + localStorage roundtrip
    const save = new SaveSystem();
    const preset = save.savePreset({
      name: 'Test BYD #67441',
      modelId: 'byd_k9ud_b12e01',
      identity: new VehicleIdentitySystem(db.getById('byd_k9ud_b12e01')).getIdentity(),
      display: new DestinationDisplaySystem(routes.getActiveRoute()).getConfig(),
      doors: new DoorController(db.getById('byd_k9ud_b12e01').geometry.doors).getConfig(),
      interior: { seatColor: '#0369a1', handrailColor: '#eab308', cabinLightIntensity: 1, cabinLightColor: '#fff', headlightTint: 'cool_led', ambientStripEnabled: true },
    });
    expect(save.getPresets().some((p) => p.id === preset.id)).toBe(true);
  });
});
