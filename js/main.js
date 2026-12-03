import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ISLAND_DATA } from './curriculum-data.js';

// =========================================================================
// 1. KHỞI TẠO SCENE, CAMERA, RENDERER & POST-PROCESSING
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd97742, 0.0045);
const skyUniforms = {
    topColor: { value: new THREE.Color(0x1e3a5f) },
    midColor: { value: new THREE.Color(0xc2593f) },
    bottomColor: { value: new THREE.Color(0x5c2c3d) }
};

const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(260, 32, 24),
    new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: [
            'varying vec3 vWorldPos;',
            'void main() {',
            '    vec4 wp = modelMatrix * vec4(position, 1.0);',
            '    vWorldPos = wp.xyz;',
            '    gl_Position = projectionMatrix * viewMatrix * wp;',
            '}'
        ].join('\n'),
        fragmentShader: [
            'uniform vec3 topColor;',
            'uniform vec3 midColor;',
            'uniform vec3 bottomColor;',
            'varying vec3 vWorldPos;',
            'void main() {',
            '    float h = normalize(vWorldPos).y;',
            '    vec3 col = mix(bottomColor, midColor, smoothstep(-0.08, 0.18, h));',
            '    col = mix(col, topColor, smoothstep(0.18, 0.72, h));',
            '    gl_FragColor = vec4(col, 1.0);',
            '}'
        ].join('\n')
    })
);
scene.add(skyDome);
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 450);
const defaultCamOffset = new THREE.Vector3(0, 18.5, 23.5);
camera.position.copy(defaultCamOffset);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.42,
    0.65,
    0.85
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 6.5;
controls.maxDistance = 95;
controls.target.set(0, 1.2, 3.8);

// =========================================================================
// 2. HỆ THỐNG ÁNH SÁNG & MẶT NƯỚC ĐẠI DƯƠNG
// =========================================================================
const hemiLight = new THREE.HemisphereLight(0xffedd5, 0x9a3412, 1.2);
hemiLight.position.set(0, 48, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffb703, 1.95);
sunLight.position.set(34, 42, 28);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 145;
const dShadow = 44;
sunLight.shadow.camera.left = -dShadow;
sunLight.shadow.camera.right = dShadow;
sunLight.shadow.camera.top = dShadow;
sunLight.shadow.camera.bottom = -dShadow;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0xfb7185, 0.9);
rimLight.position.set(-34, 20, -28);
scene.add(rimLight);

const oceanGeo = new THREE.PlaneGeometry(380, 380, 48, 48);
oceanGeo.rotateX(-Math.PI / 2);
const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
for (let i = 0; i < oceanGeo.attributes.position.count; i++) {
    oceanBaseY[i] = oceanGeo.attributes.position.getY(i);
}
const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.16,
    metalness: 0.28,
    transparent: true,
    opacity: 0.88,
    flatShading: true
});
const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
oceanMesh.position.y = -11.8;
oceanMesh.receiveShadow = true;
scene.add(oceanMesh);

const gridHelper = new THREE.GridHelper(260, 52, 0xfbbf24, 0xfed7aa);
gridHelper.position.y = -11.65;
gridHelper.material.transparent = true;
gridHelper.material.opacity = 0.22;
scene.add(gridHelper);

// =========================================================================
// 3. TẠO BIỂN BÁO TRI THỨC 3D (BILLBOARD) CHO 4 ĐẢO GIỐNG HÌNH 3 & 4
// =========================================================================
const billboardRefs = {}; // islandId -> { group, screenMesh, slideIndex, visibleScale }
const clickableTargets = []; // Mốc hình thoi + Màn hình biển báo 3D

function wrapCanvasText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let current = '';
    for (const w of words) {
        const test = current ? `${current} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && current) {
            lines.push(current);
            current = w;
        } else {
            current = test;
        }
    }
    if (current) lines.push(current);
    return lines;
}

function createBillboardTexture(isl, slideIndex = 0) {
    const slide = isl.slides[slideIndex] || isl.slides[0];
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 576;
    const ctx = canvas.getContext('2d');

    // Nền xanh hải quân đậm chuẩn Hình 3 & 4
    ctx.fillStyle = '#0f2336';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Viền phát sáng theo màu chủ đạo từng đảo
    ctx.strokeStyle = isl.accentHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    // Nhãn badge màu vàng chanh
    ctx.fillStyle = '#d8f078';
    ctx.font = 'bold 25px Inter, sans-serif';
    ctx.fillText(`${slide.badge}  (${slideIndex + 1}/${isl.slides.length})`, 58, 92);

    // Tiêu đề chính màu trắng
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Inter, sans-serif';
    const titleLines = wrapCanvasText(ctx, slide.title, 900);
    let ty = 160;
    titleLines.slice(0, 2).forEach((line) => {
        ctx.fillText(line, 58, ty);
        ty += 50;
    });

    // Nội dung tóm tắt liên thông Lớp 1–5
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '27px Inter, sans-serif';
    const bodyLines = wrapCanvasText(ctx, slide.body, 900);
    let by = ty + 20;
    bodyLines.slice(0, 4).forEach((line) => {
        ctx.fillText(line, 58, by);
        by += 42;
    });

    // Dòng gợi ý bấm mở web kiến thức ở dưới cùng
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillText(`→ ${slide.footer}`, 58, 512);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

function buildIslandBillboards() {
    Object.values(ISLAND_DATA).forEach((isl) => {
        const boardGroup = new THREE.Group();
        boardGroup.position.set(isl.boardPos.x, isl.boardPos.y, isl.boardPos.z);

        // Xoay mặt biển báo hướng về trung tâm để nhân vật bước tới dễ đọc nhất
        boardGroup.lookAt(0, isl.boardPos.y, 0);

        // Hai trụ đỡ kim loại
        const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.2, 12);
        const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
        const leftPost = new THREE.Mesh(postGeo, postMat);
        leftPost.position.set(-1.85, -0.7, -0.08);
        leftPost.castShadow = true;
        const rightPost = new THREE.Mesh(postGeo, postMat);
        rightPost.position.set(1.85, -0.7, -0.08);
        rightPost.castShadow = true;
        boardGroup.add(leftPost, rightPost);

        // Khung bảng 3D
        const frameMesh = new THREE.Mesh(
            new THREE.BoxGeometry(5.15, 2.95, 0.18),
            new THREE.MeshStandardMaterial({ color: 0x0b192c, roughness: 0.4, metalness: 0.25 })
        );
        frameMesh.position.y = 0.85;
        frameMesh.castShadow = true;
        frameMesh.userData.islandId = isl.id;
        frameMesh.userData.isBillboard = true;
        boardGroup.add(frameMesh);
        clickableTargets.push(frameMesh);

        // Màn hình nội dung Canvas
        const screenMat = new THREE.MeshBasicMaterial({
            map: createBillboardTexture(isl, 0)
        });
        const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 2.74), screenMat);
        screenMesh.position.set(0, 0.85, 0.1);
        screenMesh.userData.islandId = isl.id;
        screenMesh.userData.isBillboard = true;
        boardGroup.add(screenMesh);
        clickableTargets.push(screenMesh);

        // Mặc định thu gọn tinh tế khi ở xa, bung mượt mà khi nhân vật lại gần
        boardGroup.scale.setScalar(0.001);
        boardGroup.visible = false;
        scene.add(boardGroup);

        billboardRefs[isl.id] = {
            group: boardGroup,
            screenMesh,
            slideIndex: 0,
            currentScale: 0.001
        };
    });
}

buildIslandBillboards();

// =========================================================================
// 4. TẢI MODEL QUẦN THỂ 5 ĐẢO (.GLB) & BÓC TÁCH CÁC NODE ĐỘNG
// =========================================================================
const loader = new GLTFLoader();
const loadedWorldGroup = new THREE.Group();
scene.add(loadedWorldGroup);

const grassWindUniforms = {
    uTime: { value: 0 }
};

const dynamicWorldRefs = {
    islandDiamonds: [],
    windmillBlades: null,
    observatoryDome: null,
    hotAirBalloon: null,
    boat: null,
    clouds: [],
    birds: [],
    worldTreesWind: []
};


// =========================================================================
// =========================================================================
// 4B. MÔ HÌNH 3D BỔ SUNG: CÂY TRÊN ĐẢO SINH VẬT, HOA SÚNG & THIÊN THỂ
// =========================================================================
const MODEL_BASE_URL = 'https://huggingface.co/datasets/tuan25/curriculum-3d-models/resolve/main/';

const customSceneRefs = {
    floatingCelestials: [],
    floatingStars: [],
    waterLilies: [],
    forestTrees: [],
    forestTreeWind: []
};

const CUSTOM_MODEL_PATHS = {
    earth: `${MODEL_BASE_URL}earth-globe.glb`,
    jupiter: `${MODEL_BASE_URL}jupiter-globe.glb`,
    treePurple: `${MODEL_BASE_URL}neon-tree-purple.glb`,
    treePink: `${MODEL_BASE_URL}neon-tree-pink.glb`,
    treeOrange: `${MODEL_BASE_URL}neon-tree-orange.glb`,
    pine: `${MODEL_BASE_URL}pine-tree.glb`,
    waterLily: `${MODEL_BASE_URL}water-lily.glb`
};

function loadExtraGLB(path) {
    return new Promise((resolve, reject) => {
        loader.load(path, (gltf) => resolve(gltf.scene), undefined, reject);
    });
}

function fitModelToHeight(model, targetHeight) {
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const factor = size.y > 0 ? targetHeight / size.y : 1;
    model.scale.multiplyScalar(factor);
    model.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(model);
    model.position.y -= fitted.min.y;
    model.traverse((obj) => {
        if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
        }
    });
    return model;
}

function makeFloatingStar(radius = 0.38, color = 0xffe58a) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + i * Math.PI / 5;
        const r = i % 2 === 0 ? radius : radius * 0.43;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: radius * 0.22,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: radius * 0.055,
        bevelThickness: radius * 0.055
    });
    geometry.center();
    const material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.35,
        metalness: 0.18,
        roughness: 0.28
    });
    const star = new THREE.Mesh(geometry, material);
    star.castShadow = true;
    return star;
}

async function loadUserNatureAndSpaceModels() {
    const [purpleTree, pinkTree, orangeTree, pineTree, lily, earth, jupiter] = await Promise.all([
        loadExtraGLB(CUSTOM_MODEL_PATHS.treePurple),
        loadExtraGLB(CUSTOM_MODEL_PATHS.treePink),
        loadExtraGLB(CUSTOM_MODEL_PATHS.treeOrange),
        loadExtraGLB(CUSTOM_MODEL_PATHS.pine),
        loadExtraGLB(CUSTOM_MODEL_PATHS.waterLily),
        loadExtraGLB(CUSTOM_MODEL_PATHS.earth),
        loadExtraGLB(CUSTOM_MODEL_PATHS.jupiter)
    ]);

    const treeSpecs = [
        { model: purpleTree, x: -5.6, z: -23.4, height: 4.15, yaw: 0.35 },
        { model: pinkTree,   x:  5.0, z: -24.1, height: 4.25, yaw: -0.45 },
        { model: orangeTree, x: -5.1, z: -32.4, height: 4.35, yaw: 0.9 },
        { model: pineTree,   x:  4.8, z: -32.7, height: 4.55, yaw: -0.25 },
        { model: pineTree,   x:  0.2, z: -35.0, height: 3.75, yaw: 0.55 }
    ];
    treeSpecs.forEach((spec, index) => {
        const tree = fitModelToHeight(spec.model.clone(true), spec.height);
        tree.position.set(spec.x, 0.82, spec.z);
        tree.rotation.y = spec.yaw;
        scene.add(tree);
        customSceneRefs.forestTrees.push(tree);
        customSceneRefs.forestTreeWind.push({
            mesh: tree,
            baseRotX: tree.rotation.x,
            baseRotZ: tree.rotation.z,
            phase: spec.x * 0.45 + spec.z * 0.35 + index * 0.7
        });
    });

    const lilyPositions = [
        { x: -2.2, z: 31.2, scale: 7.2, yaw: 0.2 },
        { x:  2.0, z: 33.0, scale: 6.2, yaw: 1.7 }
    ];
    lilyPositions.forEach((p) => {
        const flower = lily.clone(true);
        flower.scale.setScalar(p.scale);
        flower.position.set(p.x, 0.86, p.z);
        flower.rotation.y = p.yaw;
        flower.traverse((obj) => {
            if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; }
        });
        scene.add(flower);
        customSceneRefs.waterLilies.push({ mesh: flower, baseY: flower.position.y, phase: Math.random() * Math.PI * 2 });
    });

    const celestialSpecs = [
        { model: earth,   x: -24.1, y: 7.7, z: -3.8, diameter: 3.55, phase: 0.2, speed: 0.22 },
        { model: jupiter, x: -31.5, y: 7.0, z:  3.3, diameter: 3.15, phase: 2.1, speed: -0.16 },
        { model: earth,   x: -28.0, y: 10.2,z:  0.1, diameter: 1.75, phase: 4.0, speed: 0.3 }
    ];
    celestialSpecs.forEach((spec, index) => {
        const globe = spec.model.clone(true);
        globe.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(globe);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        globe.scale.multiplyScalar(spec.diameter / maxDim);
        globe.position.set(spec.x, spec.y, spec.z);
        globe.traverse((obj) => {
            if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; }
        });
        scene.add(globe);
        customSceneRefs.floatingCelestials.push({
            mesh: globe, baseY: spec.y, phase: spec.phase, speed: spec.speed,
            baseX: spec.x, baseZ: spec.z, index
        });
    });

    const starColors = [0xffe58a, 0x9bdcff, 0xffffff, 0xc4b5fd];
    for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2;
        const radius = 5.3 + (i % 3) * 1.1;
        const star = makeFloatingStar(0.22 + (i % 4) * 0.055, starColors[i % starColors.length]);
        star.position.set(
            -28 + Math.cos(angle) * radius,
            4.4 + (i % 5) * 1.45,
            Math.sin(angle) * radius
        );
        star.rotation.set(Math.random() * 0.8, Math.random() * Math.PI, Math.random() * 0.8);
        scene.add(star);
        customSceneRefs.floatingStars.push({
            mesh: star, baseY: star.position.y, phase: i * 0.72,
            speed: 0.65 + (i % 4) * 0.12
        });
    }
}

function hideOriginalForestTreeGroups(root) {
    const candidates = [];
    root.traverse((obj) => {
        if (!obj.isGroup || !/(tree|pine|plant|mangrove|foliage)/i.test(obj.name || '')) return;
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        if (worldPos.z < -16 && worldPos.z > -40 && Math.abs(worldPos.x) < 10 && worldPos.y < 9) {
            candidates.push(obj);
        }
    });
    candidates.slice(0, 4).forEach((obj) => { obj.visible = false; });
}

function loadCustomWorldGLB() {
    return new Promise((resolve, reject) => {
        loader.load(
            `${MODEL_BASE_URL}curriculum-3d-world-5-islands.glb`,
            (gltf) => {
                const root = gltf.scene;
                root.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;

                        child.updateMatrixWorld(true);
                        const wp = new THREE.Vector3();
                        child.getWorldPosition(wp);
                        if (child.geometry) {
                            child.geometry.computeBoundingBox();
                            const bb = child.geometry.boundingBox;
                            const h = bb.max.y - bb.min.y;
                            const w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
                            if (h < 0.25 && w > 2.0 && wp.y > 0.7 && wp.y < 1.1) {
                                if (Math.abs(wp.y - 0.82) < 0.005) child.position.y += 0.015;
                                else if (Math.abs(wp.y - 0.83) < 0.005) child.position.y += 0.025;
                                else if (Math.abs(wp.y - 0.84) < 0.005) child.position.y += 0.035;

                                if (child.material) {
                                    child.material = child.material.clone();
                                    child.material.polygonOffset = true;
                                    child.material.polygonOffsetFactor = -2;
                                    child.material.polygonOffsetUnits = -2;
                                }
                            }
                        }

                        if (child.userData && child.userData.islandId) {
                            clickableTargets.push(child);
                        }
                    }

                    if (child.userData && child.userData.islandId && child.children && child.children.length === 2) {
                        dynamicWorldRefs.islandDiamonds.push({
                            mesh: child,
                            baseY: child.position.y,
                            islandId: child.userData.islandId
                        });
                    }
                });

                const eastIsland = root.getObjectByName('Island_2_East_Energy');
                if (eastIsland) {
                    eastIsland.traverse((obj) => {
                        if (obj.children && obj.children.length === 4 && Math.abs(obj.position.x + 0.6) < 0.15 && obj.position.y > 2.5) {
                            dynamicWorldRefs.windmillBlades = obj;
                        }
                    });
                }

                const southIsland = root.getObjectByName('Island_3_South_Water');
                if (southIsland) {
                    southIsland.updateMatrixWorld(true);
                    southIsland.traverse((obj) => {
                        if (obj.children && obj.children.length === 3 && Math.abs(obj.position.z - 4.2) < 0.25) {
                            dynamicWorldRefs.boat = obj;
                        }
                        if (obj.isMesh && obj.geometry) {
                            obj.geometry.computeBoundingBox();
                            const bb = obj.geometry.boundingBox;
                            const sizeX = bb.max.x - bb.min.x;
                            const sizeY = bb.max.y - bb.min.y;

                            if (sizeX > 11.5 && sizeX < 12.5 && sizeY < 0.6) {
                                obj.position.z += 0.55;
                                obj.scale.set(1.03, 1.0, 1.08);

                                const lakeMat = new THREE.MeshPhysicalMaterial({
                                    color: 0x0ea5e9,
                                    emissive: 0x0369a1,
                                    emissiveIntensity: 0.22,
                                    roughness: 0.08,
                                    metalness: 0.1,
                                    transmission: 0.68,
                                    transparent: true,
                                    opacity: 0.78,
                                    ior: 1.333,
                                    thickness: 1.2
                                });
                                lakeMat.onBeforeCompile = (shader) => {
                                    shader.uniforms.uTime = grassWindUniforms.uTime;
                                    shader.vertexShader = `
                                        uniform float uTime;
                                        varying vec3 vLakePos;
                                    ` + shader.vertexShader;
                                    shader.vertexShader = shader.vertexShader.replace(
                                        '#include <begin_vertex>',
                                        `
                                        #include <begin_vertex>
                                        vLakePos = position;
                                        float ripple = sin(position.x * 1.6 + uTime * 2.6) * 0.035
                                                     + cos(position.z * 1.9 - uTime * 2.1) * 0.035;
                                        transformed.y += ripple;
                                        `
                                    );
                                    shader.fragmentShader = `
                                        uniform float uTime;
                                        varying vec3 vLakePos;
                                    ` + shader.fragmentShader;
                                    shader.fragmentShader = shader.fragmentShader.replace(
                                        '#include <dithering_fragment>',
                                        `
                                        float flow1 = sin(vLakePos.x * 2.4 + vLakePos.z * 1.8 - uTime * 3.2);
                                        float flow2 = cos(vLakePos.x * 1.7 - vLakePos.z * 2.6 + uTime * 2.5);
                                        float caustic = smoothstep(0.65, 1.0, (flow1 + flow2) * 0.5);
                                        gl_FragColor.rgb += vec3(0.45, 0.85, 1.0) * caustic * 0.35;
                                        #include <dithering_fragment>
                                        `
                                    );
                                };
                                obj.material = lakeMat;
                                obj.receiveShadow = true;
                            }

                            if (sizeX > 2.4 && sizeX < 3.2 && sizeY > 7.5 && sizeY < 9.0) {
                                obj.position.z -= 0.55;
                                obj.position.y += 0.18;
                                obj.scale.set(1.05, 1.06, 1.15);

                                const fallMat = new THREE.MeshPhysicalMaterial({
                                    color: 0x38bdf8,
                                    emissive: 0x0284c7,
                                    emissiveIntensity: 0.32,
                                    roughness: 0.12,
                                    metalness: 0.05,
                                    transparent: true,
                                    opacity: 0.84
                                });
                                fallMat.onBeforeCompile = (shader) => {
                                    shader.uniforms.uTime = grassWindUniforms.uTime;
                                    shader.vertexShader = `
                                        varying vec3 vFallPos;
                                    ` + shader.vertexShader;
                                    shader.vertexShader = shader.vertexShader.replace(
                                        '#include <begin_vertex>',
                                        `
                                        #include <begin_vertex>
                                        vFallPos = position;
                                        `
                                    );
                                    shader.fragmentShader = `
                                        uniform float uTime;
                                        varying vec3 vFallPos;
                                    ` + shader.fragmentShader;
                                    shader.fragmentShader = shader.fragmentShader.replace(
                                        '#include <dithering_fragment>',
                                        `
                                        float streak = sin(vFallPos.x * 6.5 + sin(vFallPos.y * 1.4 + uTime * 7.5)) * 0.5 + 0.5;
                                        float foam = smoothstep(0.62, 0.98, streak);
                                        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.92, 0.98, 1.0), foam * 0.55);
                                        #include <dithering_fragment>
                                        `
                                    );
                                };
                                obj.material = fallMat;
                            }
                        }
                    });

                    const spillwayGeo = new THREE.BoxGeometry(2.85, 0.24, 2.3);
                    const spillwayMat = new THREE.MeshPhysicalMaterial({
                        color: 0x0ea5e9,
                        emissive: 0x0284c7,
                        emissiveIntensity: 0.28,
                        roughness: 0.08,
                        transparent: true,
                        opacity: 0.82
                    });
                    spillwayMat.onBeforeCompile = (shader) => {
                        shader.uniforms.uTime = grassWindUniforms.uTime;
                        shader.vertexShader = `varying vec3 vSpillPos;\n` + shader.vertexShader;
                        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvSpillPos = position;`);
                        shader.fragmentShader = `uniform float uTime;\nvarying vec3 vSpillPos;\n` + shader.fragmentShader;
                        shader.fragmentShader = shader.fragmentShader.replace(
                            '#include <dithering_fragment>',
                            `
                            float wave = sin(vSpillPos.z * 5.0 - uTime * 7.0) * 0.5 + 0.5;
                            gl_FragColor.rgb += vec3(0.4, 0.8, 1.0) * smoothstep(0.6, 1.0, wave) * 0.35;
                            #include <dithering_fragment>
                            `
                        );
                    };
                    const spillwayMesh = new THREE.Mesh(spillwayGeo, spillwayMat);
                    spillwayMesh.position.set(0, 0.78, 36.35);
                    spillwayMesh.receiveShadow = true;
                    scene.add(spillwayMesh);
                }

                const westIsland = root.getObjectByName('Island_4_West_Sky');
                if (westIsland) {
                    westIsland.traverse((obj) => {
                        if (obj.isGroup && obj.children.length === 3 && obj.position.y > 4.5) {
                            dynamicWorldRefs.hotAirBalloon = obj;
                        }
                        if (obj.isGroup && obj.children.length === 3 && Math.abs(obj.position.x + 3.6) < 0.1) {
                            dynamicWorldRefs.observatoryDome = obj;
                        }
                    });
                }

                hideOriginalForestTreeGroups(root);

                const grassField = root.getObjectByName('Baked_3D_Grass_Field');
                if (grassField && grassField.isMesh && grassField.material) {
                    grassField.castShadow = false;
                    grassField.material.onBeforeCompile = (shader) => {
                        shader.uniforms.uTime = grassWindUniforms.uTime;
                        shader.vertexShader = `
                            uniform float uTime;
                            varying vec3 vGrassWorldPos;
                            varying float vGrassTipFactor;
                        ` + shader.vertexShader;

                        shader.vertexShader = shader.vertexShader.replace(
                            '#include <begin_vertex>',
                            `
                            #include <begin_vertex>
                            vGrassWorldPos = position;
                            float tipWeight = smoothstep(0.12, 0.90, color.r);
                            vGrassTipFactor = tipWeight;
                            float bendFactor = tipWeight * tipWeight;
                            float gust = sin(position.x * 0.45 + position.z * 0.35 + uTime * 2.4) * 0.085
                                       + cos(position.x * 0.95 - position.z * 0.82 + uTime * 3.8) * 0.035;
                            transformed.x += gust * bendFactor;
                            transformed.z += gust * 0.65 * bendFactor;
                            transformed.y -= abs(gust) * 0.18 * bendFactor;
                            `
                        );

                        shader.fragmentShader = `
                            varying vec3 vGrassWorldPos;
                            varying float vGrassTipFactor;
                        ` + shader.fragmentShader;

                        shader.fragmentShader = shader.fragmentShader.replace(
                            '#include <color_fragment>',
                            `
                            #include <color_fragment>
                            vec3 islandBaseCol = vec3(0.130, 0.366, 0.004);
                            vec3 islandTipCol  = vec3(0.450, 0.720, 0.060);

                            if (vGrassWorldPos.z < -14.0) {
                                islandBaseCol = vec3(0.130, 0.366, 0.004);
                                islandTipCol  = vec3(0.420, 0.700, 0.055);
                            } else if (vGrassWorldPos.x > 14.0) {
                                islandBaseCol = vec3(0.694, 0.184, 0.002);
                                islandTipCol  = vec3(0.985, 0.560, 0.080);
                            } else if (vGrassWorldPos.z > 14.0) {
                                islandBaseCol = vec3(0.004, 0.296, 0.246);
                                islandTipCol  = vec3(0.120, 0.740, 0.680);
                            } else if (vGrassWorldPos.x < -14.0) {
                                islandBaseCol = vec3(0.220, 0.262, 0.939);
                                islandTipCol  = vec3(0.550, 0.680, 1.000);
                            }

                            diffuseColor.rgb = mix(islandBaseCol, islandTipCol, clamp(vGrassTipFactor, 0.0, 1.0));
                            `
                        );
                    };
                    grassField.material.needsUpdate = true;
                }

                root.updateMatrixWorld(true);
                root.traverse((node) => {
                    if (
                        node.children &&
                        node.children.length === 4 &&
                        node.position.y > 9.0 &&
                        !node.userData?.islandId
                    ) {
                        dynamicWorldRefs.clouds.push({
                            mesh: node,
                            baseY: node.position.y,
                            phase: Math.random() * Math.PI * 2
                        });
                    }

                    if (
                        node.children &&
                        node.children.length === 2 &&
                        node.children[0].isMesh &&
                        node.children[1].isMesh &&
                        Math.abs(Math.abs(node.children[0].position.x) - 0.22) < 0.05 &&
                        Math.abs(Math.abs(node.children[1].position.x) - 0.22) < 0.05
                    ) {
                        const rad = Math.max(10.5, Math.min(26.0, Math.hypot(node.position.x, node.position.z)));
                        const leftWing = node.children[0];
                        const rightWing = node.children[1];
                        dynamicWorldRefs.birds.push({
                            group: node,
                            leftWing,
                            rightWing,
                            leftBaseZ: leftWing.rotation.z,
                            rightBaseZ: rightWing.rotation.z,
                            radius: rad,
                            height: Math.min(node.position.y, 7.8),
                            speed: 0.28 + (dynamicWorldRefs.birds.length % 3) * 0.06,
                            offset: Math.atan2(node.position.z, node.position.x)
                        });
                    }
                });

                loadedWorldGroup.add(root);
                const seenTreeRoots = new Set();
                root.traverse((obj) => {
                    if (!obj.isMesh || !obj.geometry) return;
                    if (
                        obj.name === 'Baked_3D_Grass_Field' ||
                        obj.userData?.islandId ||
                        /water|lake|fall|bridge|lamp|road|path|ground|terrain|sky|cloud|bird/i.test(obj.name || '')
                    ) {
                        return;
                    }

                    obj.geometry.computeBoundingBox();
                    const bb = obj.geometry.boundingBox;
                    if (!bb) return;
                    const sx = bb.max.x - bb.min.x;
                    const sy = bb.max.y - bb.min.y;
                    const sz = bb.max.z - bb.min.z;

                    const wp = new THREE.Vector3();
                    obj.getWorldPosition(wp);
                    const isTreeLike =
                        sy >= 1.1 && sy <= 6.5 &&
                        sx >= 0.4 && sx <= 4.5 &&
                        sz >= 0.4 && sz <= 4.5 &&
                        wp.y >= 0.6 && wp.y <= 9.0;

                    if (isTreeLike) {
                        const target = (obj.parent && obj.parent !== root && obj.parent.children.length <= 3)
                            ? obj.parent
                            : obj;
                        if (seenTreeRoots.has(target.uuid)) return;
                        seenTreeRoots.add(target.uuid);

                        dynamicWorldRefs.worldTreesWind.push({
                            mesh: target,
                            baseRotX: target.rotation.x,
                            baseRotZ: target.rotation.z,
                            phase: wp.x * 0.4 + wp.z * 0.35
                        });
                    }
                });
                resolve(root);
            },
            undefined,
            (err) => reject(err)
        );
    });
}

// =========================================================================
// 5. TẢI MODEL NHÂN VẬT CỦA BẠN (pupil-standing.glb) & ANIMATION MIXER
// =========================================================================
const playerContainer = new THREE.Group();
playerContainer.name = 'Player_Root';
playerContainer.position.set(0, 0.95, 3.8);
scene.add(playerContainer);

const footHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 32),
    new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide
    })
);
footHalo.rotation.x = -Math.PI / 2;
footHalo.position.y = 0.03;
playerContainer.add(footHalo);

let characterMixer = null;
const characterActions = {};
let activeActionName = 'Idle';
let characterModel = null;

function fadeToAction(name, duration = 0.22) {
    if (!characterActions[name] || activeActionName === name) return;
    const prev = characterActions[activeActionName];
    const next = characterActions[name];

    if (prev) prev.fadeOut(duration);
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(duration).play();
    activeActionName = name;
}

function loadCustomCharacterGLB() {
    return new Promise((resolve, reject) => {
        loader.load(
            `${MODEL_BASE_URL}pupil-standing.glb`,
            (gltf) => {
                characterModel = gltf.scene;

                characterModel.updateMatrixWorld(true);
                const box = new THREE.Box3().setFromObject(characterModel);
                const size = new THREE.Vector3();
                box.getSize(size);
                const targetHeight = 1.65;
                const scaleFactor = size.y > 0 ? targetHeight / size.y : 1.0;
                characterModel.scale.setScalar(scaleFactor);

                characterModel.position.y = 0;

                characterModel.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });

                playerContainer.add(characterModel);

                if (gltf.animations && gltf.animations.length > 0) {
                    characterMixer = new THREE.AnimationMixer(characterModel);
                    gltf.animations.forEach((clip) => {
                        const action = characterMixer.clipAction(clip);
                        characterActions[clip.name] = action;
                    });

                    if (characterActions['Idle']) {
                        characterActions['Idle'].play();
                        activeActionName = 'Idle';
                    }
                }

                resolve(characterModel);
            },
            undefined,
            (err) => reject(err)
        );
    });
}
// =========================================================================
// 6. HIỆU ỨNG KHÔNG GIAN (VỆT GIÓ UỐN LƯỢN, HẠT SÁNG, DẤU CHÂN)
// =========================================================================
const windRibbons = [];
let ambientParticles = null;
let ambientParticleData = [];

const trailPoints = [];
const MAX_TRAIL_POINTS = 26;
let playerTrailLine = null;

function buildBrunoAtmosphere() {
    const ribbonMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide
    });

    for (let i = 0; i < 12; i++) {
        const pts = [];
        for (let j = 0; j < 7; j++) {
            pts.push(new THREE.Vector3(j * 0.9, Math.sin(j * 0.85) * 0.25, Math.cos(j * 0.65) * 0.2));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 16, 0.032, 4, false);
        const mesh = new THREE.Mesh(geo, ribbonMat);

        const ang = (i / 12) * Math.PI * 2;
        const rad = 11 + (i % 4) * 6.8;
        mesh.position.set(Math.cos(ang) * rad, 2.4 + (i % 4) * 2.1, Math.sin(ang) * rad);
        mesh.rotation.y = ang + Math.PI * 0.5;
        scene.add(mesh);

        windRibbons.push({
            mesh,
            angle: ang,
            radius: rad,
            baseY: mesh.position.y,
            speed: 0.18 + (i % 3) * 0.05
        });
    }

    const count = 220;
    const pGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    ambientParticleData = [];

    for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * 78;
        const y = 1.0 + Math.random() * 14;
        const z = (Math.random() - 0.5) * 78;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
        ambientParticleData.push({
            x, y, z,
            speedY: 0.25 + Math.random() * 0.45,
            drift: 0.45 + Math.random() * 0.6,
            phase: Math.random() * Math.PI * 2
        });
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const pMat = new THREE.PointsMaterial({
        color: 0xffd166,
        size: 0.42,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    ambientParticles = new THREE.Points(pGeo, pMat);
    scene.add(ambientParticles);

    const trailGeo = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(MAX_TRAIL_POINTS * 3);
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.55
    });
    playerTrailLine = new THREE.Line(trailGeo, trailMat);
    playerTrailLine.frustumCulled = false;
    scene.add(playerTrailLine);
}

buildBrunoAtmosphere();

// =========================================================================
// 6B. SINH VẬT CUTE TRÊN ĐẢO SINH VẬT & HIỆU ỨNG TÉ NƯỚC HỒ ĐẢO NƯỚC
// =========================================================================
const cuteCreatures = [];
const cuteButterflies = [];
const waterSplashDrops = [];
const waterRippleRings = [];
let splashCooldown = 0;

function createCuteBunny(colorHex = 0xffffff, earInnerHex = 0xfda4af) {
    const g = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7 });
    const innerMat = new THREE.MeshStandardMaterial({ color: earInnerHex, roughness: 0.6 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), furMat);
    body.scale.set(0.95, 0.9, 1.15);
    body.position.y = 0.22;
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), furMat);
    head.position.set(0, 0.4, 0.18);
    head.castShadow = true;
    g.add(head);

    [-0.065, 0.065].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.18, 4, 8), furMat);
        ear.position.set(ex, 0.62, 0.16);
        ear.rotation.x = -0.12;
        g.add(ear);

        const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.13, 4, 6), innerMat);
        inner.position.set(ex, 0.62, 0.175);
        inner.rotation.x = -0.12;
        g.add(inner);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
        eye.position.set(ex * 1.35, 0.43, 0.34);
        g.add(eye);
    });

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), innerMat);
    nose.position.set(0, 0.39, 0.36);
    g.add(nose);

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), furMat);
    tail.position.set(0, 0.22, -0.27);
    g.add(tail);

    return g;
}

function createCuteFox() {
    const g = new THREE.Group();
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.48), orangeMat);
    body.position.y = 0.24;
    body.castShadow = true;
    g.add(body);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.14), whiteMat);
    chest.position.set(0, 0.23, 0.22);
    g.add(chest);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.28), orangeMat);
    head.position.set(0, 0.44, 0.24);
    head.castShadow = true;
    g.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.14), whiteMat);
    snout.position.set(0, 0.38, 0.42);
    g.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), darkMat);
    nose.position.set(0, 0.41, 0.49);
    g.add(nose);

    [-0.09, 0.09].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 4), orangeMat);
        ear.position.set(ex, 0.62, 0.22);
        g.add(ear);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), darkMat);
        eye.position.set(ex * 1.1, 0.47, 0.385);
        g.add(eye);
    });

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), orangeMat);
    tail.rotation.x = -Math.PI * 0.35;
    tail.position.set(0, 0.3, -0.36);
    g.add(tail);

    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), whiteMat);
    tailTip.rotation.x = -Math.PI * 0.35;
    tailTip.position.set(0, 0.36, -0.49);
    g.add(tailTip);

    return g;
}

function createCuteChick() {
    const g = new THREE.Group();
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.5 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), yellowMat);
    body.position.y = 0.18;
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), yellowMat);
    head.position.set(0, 0.34, 0.07);
    head.castShadow = true;
    g.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.33, 0.22);
    g.add(beak);

    [-0.05, 0.05].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
        eye.position.set(ex, 0.36, 0.195);
        g.add(eye);
    });

    return g;
}

function buildForestCuteCreatures() {
    // Đảo Sinh Vật nằm tại tâm (0, 0, -28)
    const specs = [
        { mesh: createCuteBunny(0xffffff, 0xfda4af), cx: -4.2, cz: -24.2, rx: 1.8, rz: 1.5, speed: 1.35, hop: true },
        { mesh: createCuteBunny(0xfef3c7, 0xfb7185), cx: 4.5, cz: -25.0, rx: 1.6, rz: 1.9, speed: 1.15, hop: true },
        { mesh: createCuteFox(), cx: 5.2, cz: -31.5, rx: 2.1, rz: 1.6, speed: 0.95, hop: false },
        { mesh: createCuteChick(), cx: -5.4, cz: -31.2, rx: 1.4, rz: 1.4, speed: 1.65, hop: true },
        { mesh: createCuteChick(), cx: -4.8, cz: -32.0, rx: 1.2, rz: 1.3, speed: 1.75, hop: true }
    ];

    specs.forEach((s, idx) => {
        s.mesh.position.set(s.cx, 0.82, s.cz);
        scene.add(s.mesh);
        cuteCreatures.push({
            ...s,
            phase: idx * 1.4
        });
    });

    // Đàn bướm nhiều màu bay lượn quanh vườn hoa Đảo Sinh Vật
    const wingColors = [0xf472b6, 0x38bdf8, 0xfde047, 0xc084fc];
    for (let i = 0; i < 10; i++) {
        const bGroup = new THREE.Group();
        const wMat = new THREE.MeshBasicMaterial({
            color: wingColors[i % wingColors.length],
            side: THREE.DoubleSide
        });
        const wGeo = new THREE.PlaneGeometry(0.16, 0.12);
        const leftW = new THREE.Mesh(wGeo, wMat);
        leftW.position.x = -0.08;
        const rightW = new THREE.Mesh(wGeo, wMat);
        rightW.position.x = 0.08;
        bGroup.add(leftW, rightW);

        const cx = (Math.random() - 0.5) * 11;
        const cz = -28 + (Math.random() - 0.5) * 10;
        const baseY = 1.4 + Math.random() * 1.2;
        bGroup.position.set(cx, baseY, cz);
        scene.add(bGroup);

        cuteButterflies.push({
            group: bGroup,
            leftW,
            rightW,
            cx,
            cz,
            baseY,
            radius: 0.9 + Math.random() * 1.3,
            speed: 1.4 + Math.random() * 0.9,
            phase: Math.random() * Math.PI * 2
        });
    }
}

buildForestCuteCreatures();

function isInsideSouthLake(x, z) {
    // Hồ nước trên Đảo Nước nằm quanh (0, 31.7) bán kính ~6.0 + dải tràn ra đỉnh thác (z=35.2..37.3)
    const distLake = Math.hypot(x - 0, z - 31.7);
    const distMound = Math.hypot(x - 4.5, z - 29.5);
    const inSpillway = Math.abs(x) <= 1.35 && z >= 35.0 && z <= 37.3;
    return (distLake <= 5.95 || inSpillway) && distMound >= 3.25;
}

function spawnWaterSplash(x, y, z, intensity = 1.0) {
    // Vòng gợn sóng lan tỏa trên mặt nước
    const ringGeo = new THREE.RingGeometry(0.18, 0.34, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(x, y + 0.04, z);
    scene.add(ring);
    waterRippleRings.push({ mesh: ring, age: 0, maxAge: 0.85 });

    // Các giọt nước bắn tung tóe lên trên
    const dropCount = Math.round(10 * intensity);
    const dropGeo = new THREE.SphereGeometry(0.065, 6, 6);
    for (let i = 0; i < dropCount; i++) {
        const dropMat = new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xffffff : 0x7dd3fc,
            transparent: true,
            opacity: 0.92
        });
        const drop = new THREE.Mesh(dropGeo, dropMat);
        drop.position.set(
            x + (Math.random() - 0.5) * 0.35,
            y + 0.12,
            z + (Math.random() - 0.5) * 0.35
        );
        const angle = Math.random() * Math.PI * 2;
        const speedHoriz = (0.7 + Math.random() * 1.4) * intensity;
        const vel = new THREE.Vector3(
            Math.cos(angle) * speedHoriz,
            (2.2 + Math.random() * 2.1) * intensity,
            Math.sin(angle) * speedHoriz
        );
        scene.add(drop);
        waterSplashDrops.push({ mesh: drop, vel, age: 0, maxAge: 0.65 });
    }
}

function updatePlayerTrail(pos) {
    trailPoints.unshift(new THREE.Vector3(pos.x, pos.y + 0.15, pos.z));
    if (trailPoints.length > MAX_TRAIL_POINTS) {
        trailPoints.pop();
    }
    const attr = playerTrailLine.geometry.attributes.position;
    for (let i = 0; i < MAX_TRAIL_POINTS; i++) {
        const p = trailPoints[Math.min(i, trailPoints.length - 1)] || pos;
        attr.setXYZ(i, p.x, p.y, p.z);
    }
    attr.needsUpdate = true;
}

// =========================================================================
// 7. VẬT LÝ DI CHUYỂN & KIỂM TRA ĐỊA HÌNH 5 ĐẢO + 4 CẦU NỐI
// =========================================================================
function getWalkableSurfaceHeight(x, z) {
    const distCenter = Math.hypot(x, z);
    if (distCenter <= 11.8) {
        return distCenter <= 4.7 ? 0.95 : 0.82;
    }

    for (const isl of Object.values(ISLAND_DATA)) {
        const d = Math.hypot(x - isl.position.x, z - isl.position.z);
        if (d <= isl.radius - 0.35) {
            if (isl.id === 'forest' && Math.hypot(x - 0, z - (-31.8)) < 4.4) return 3.12;
            if (isl.id === 'energy' && Math.hypot(x - 31.6, z - 0) < 4.1) return 3.24;
            if (isl.id === 'sky' && Math.hypot(x - (-31.6), z - 0) < 4.0) return 3.64;
            if (isl.id === 'water') {
                if (Math.hypot(x - 4.5, z - 29.5) < 3.2) return 3.14;
                if (isInsideSouthLake(x, z)) return 0.64;
            }
            return 0.82;
        }
    }

    const dirs = [
        { x: 0, z: -1 },
        { x: 1, z: 0 },
        { x: 0, z: 1 },
        { x: -1, z: 0 }
    ];
    for (const dir of dirs) {
        const along = x * dir.x + z * dir.z;
        const perp = Math.abs(-x * dir.z + z * dir.x);
        if (along >= 11.0 && along <= 18.0 && perp <= 1.25) {
            const t = (along - 14.4) / 6.8;
            const arch = Math.max(0, Math.cos(t * Math.PI * 0.8)) * 0.36;
            return 0.95 + arch;
        }
    }

    return null;
}

const playerPhysics = {
    velocityY: 0,
    isGrounded: true,
    groundY: 0.95,
    currentSpeed: 0
};

// =========================================================================
// 8. LOGIC BIỂN BÁO 3D TỰ HIỆN KHI LẠI GẦN & MỞ WEB KIẾN THỨC
// =========================================================================
const keys = {};
let nearIslandId = null;      // Đảo nhân vật đang đứng gần
let dismissedIslandId = null; // Đảo vừa bấm Thoát (ESC) để tránh tự bật lại ngay khi chưa rời đi
let isWebModalOpen = false;
let isDrawerOpen = false;
let isNightMode = false;
let cameraFollow = true;
let currentCameraPreset = 0; // 0: Toàn cảnh chéo, 1: Theo lưng nhân vật (Vai), 2: Nhìn từ trên cao (Top-Down)

const CAMERA_PRESETS = [
    {
        id: 'overview',
        label: 'Góc 1: Toàn cảnh',
        shortLabel: 'Góc 1',
        getOffset: () => new THREE.Vector3(0, 18.5, 23.5),
        targetY: 1.0
    },
    {
        id: 'third_person',
        label: 'Góc 2: Sau lưng',
        shortLabel: 'Góc 2',
        getOffset: (rotY) => new THREE.Vector3(-Math.sin(rotY) * 9.5, 5.2, -Math.cos(rotY) * 9.5),
        targetY: 1.45
    },
    {
        id: 'top_down',
        label: 'Góc 3: Trên cao',
        shortLabel: 'Góc 3',
        getOffset: () => new THREE.Vector3(0, 32.0, 7.5),
        targetY: 0.6
    }
];

function applyCameraPreset(index, smooth = false) {
    currentCameraPreset = ((index % CAMERA_PRESETS.length) + CAMERA_PRESETS.length) % CAMERA_PRESETS.length;
    const preset = CAMERA_PRESETS[currentCameraPreset];
    const lbl = document.getElementById('camera-view-label');
    if (lbl) lbl.textContent = preset.label;

    const desiredTarget = new THREE.Vector3(
        playerContainer.position.x,
        playerContainer.position.y + preset.targetY,
        playerContainer.position.z
    );
    const offset = preset.getOffset(playerContainer.rotation.y);
    const desiredCamPos = playerContainer.position.clone().add(offset);

    if (!smooth) {
        controls.target.copy(desiredTarget);
        camera.position.copy(desiredCamPos);
        controls.update();
    }
}

// Trạng thái Cắt cảnh (Cutscene) khi đi qua cầu sang đảo
const bridgeCutscene = {
    active: false,
    timer: 0,
    duration: 2.35,
    startCamPos: new THREE.Vector3(),
    endCamPos: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    endTarget: new THREE.Vector3(),
    lastZoneKey: 'center', // 'center' | 'forest' | 'energy' | 'water' | 'sky'
    lastBridgeDir: null
};

const cineBarsEl = document.getElementById('cinematic-bars');
const cineSubEl = document.getElementById('cine-sub');
const cineTitleEl = document.getElementById('cine-title');

function triggerBridgeCutscene(titleText, subText, focusPos, camEndPos) {
    bridgeCutscene.active = true;
    bridgeCutscene.timer = 0;
    bridgeCutscene.startCamPos.copy(camera.position);
    bridgeCutscene.startTarget.copy(controls.target);
    bridgeCutscene.endTarget.copy(focusPos);
    bridgeCutscene.endCamPos.copy(camEndPos);

    if (cineSubEl) cineSubEl.textContent = subText;
    if (cineTitleEl) cineTitleEl.textContent = titleText;
    if (cineBarsEl) cineBarsEl.classList.add('active');
}

function stopBridgeCutscene() {
    bridgeCutscene.active = false;
    if (cineBarsEl) cineBarsEl.classList.remove('active');
}

function getPlayerBridgeOrIslandState(x, z) {
    // 1. Kiểm tra đang ở trên 4 cây cầu (bán kính từ tâm 10.6 -> 18.4)
    const bridges = [
        { dir: 'north', islandId: 'forest', ax: 0, az: -1 },
        { dir: 'east', islandId: 'energy', ax: 1, az: 0 },
        { dir: 'south', islandId: 'water', ax: 0, az: 1 },
        { dir: 'west', islandId: 'sky', ax: -1, az: 0 }
    ];
    for (const b of bridges) {
        const along = x * b.ax + z * b.az;
        const perp = Math.abs(-x * b.az + z * b.ax);
        if (along >= 10.6 && along <= 18.4 && perp <= 1.55) {
            return { type: 'bridge', bridge: b, along };
        }
    }

    // 2. Đảo trung tâm
    if (Math.hypot(x, z) < 10.6) {
        return { type: 'zone', zoneKey: 'center' };
    }

    // 3. 4 đảo vệ tinh
    for (const isl of Object.values(ISLAND_DATA)) {
        if (Math.hypot(x - isl.position.x, z - isl.position.z) <= isl.radius) {
            return { type: 'zone', zoneKey: isl.id };
        }
    }
    return null;
}

const billboardBar = document.getElementById('billboardBar');
const bbTitleEl = document.getElementById('bbTitle');
const virtualControlsEl = document.getElementById('virtual-controls');

const webPanel = document.getElementById('web-knowledge-panel');
const knowledgeIframe = document.getElementById('knowledgeIframe');
const openNewTabLink = document.getElementById('openNewTabLink');
const panelTitleEl = document.getElementById('panelTitle');

function openKnowledgeWeb(islandId) {
    const isl = ISLAND_DATA[islandId];
    if (!isl) return;

    isWebModalOpen = true;
    panelTitleEl.textContent = `${isl.badge} · ${isl.title}`;
    knowledgeIframe.src = isl.targetUrl;
    openNewTabLink.href = isl.targetUrl;
    webPanel.style.display = 'flex';
}

function closeKnowledgeWeb() {
    isWebModalOpen = false;
    webPanel.style.display = 'none';
}

function changeBillboardSlide(islandId, step) {
    const isl = ISLAND_DATA[islandId];
    const ref = billboardRefs[islandId];
    if (!isl || !ref) return;

    const total = isl.slides.length;
    ref.slideIndex = (ref.slideIndex + step + total) % total;
    ref.screenMesh.material.map.dispose();
    ref.screenMesh.material.map = createBillboardTexture(isl, ref.slideIndex);
    ref.screenMesh.material.needsUpdate = true;
}

function syncBillboardBarUI() {
    const activeId = nearIslandId && nearIslandId !== dismissedIslandId ? nearIslandId : null;
    if (activeId && !isWebModalOpen) {
        const isl = ISLAND_DATA[activeId];
        bbTitleEl.textContent = `${isl.shortName} · ${isl.subtitle}`;
        billboardBar.classList.add('show');
        if (virtualControlsEl) virtualControlsEl.style.opacity = '0.2';
    } else {
        billboardBar.classList.remove('show');
        if (virtualControlsEl) virtualControlsEl.style.opacity = '1';
    }
}

window.addEventListener('keydown', (e) => {
    const code = e.code;
    keys[code] = true;

    if (code === 'Escape') {
        if (isWebModalOpen) {
            closeKnowledgeWeb();
            return;
        }
        if (isDrawerOpen) {
            closeDrawerModal();
            return;
        }
        if (!fullMapModal.classList.contains('hidden')) {
            toggleMinimapModal();
            return;
        }
        if (nearIslandId && nearIslandId !== dismissedIslandId) {
            dismissedIslandId = nearIslandId;
            syncBillboardBarUI();
            return;
        }
    }

    if (isWebModalOpen) return;

    if (code === 'KeyM') {
        toggleMinimapModal();
        return;
    }
    if (code === 'KeyR') {
        respawnAtCenter();
        return;
    }
    if (code === 'KeyC') {
        applyCameraPreset(currentCameraPreset + 1, false);
        return;
    }

    const activeBoardId = nearIslandId && nearIslandId !== dismissedIslandId ? nearIslandId : nearIslandId;
    if ((code === 'Enter' || code === 'KeyE') && activeBoardId) {
        openKnowledgeWeb(activeBoardId);
    } else if (nearIslandId && nearIslandId !== dismissedIslandId && code === 'BracketRight') {
        changeBillboardSlide(nearIslandId, 1);
    } else if (nearIslandId && nearIslandId !== dismissedIslandId && code === 'BracketLeft') {
        changeBillboardSlide(nearIslandId, -1);
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

document.querySelectorAll('[data-key]').forEach((btn) => {
    const k = btn.getAttribute('data-key');
    const press = (e) => {
        e.preventDefault();
        keys[k] = true;
        btn.classList.add('pressed');
    };
    const release = (e) => {
        e.preventDefault();
        keys[k] = false;
        btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
});

function teleportPlayerTo(targetKey) {
    let tx = 0, ty = 0.95, tz = 3.8;
    if (targetKey !== 'center' && ISLAND_DATA[targetKey]) {
        const isl = ISLAND_DATA[targetKey];
        tx = isl.portalPos.x * 0.96;
        tz = isl.portalPos.z * 0.96;
        ty = 0.85;
        dismissedIslandId = null;
    }
    const deltaX = tx - playerContainer.position.x;
    const deltaZ = tz - playerContainer.position.z;

    playerContainer.position.set(tx, ty, tz);
    playerPhysics.groundY = ty;
    playerPhysics.velocityY = 0;
    playerPhysics.isGrounded = true;
    trailPoints.length = 0;

    stopBridgeCutscene();
    bridgeCutscene.lastZoneKey = targetKey;
    bridgeCutscene.lastBridgeDir = null;
    applyCameraPreset(currentCameraPreset, false);
}

function respawnAtCenter() {
    dismissedIslandId = null;
    teleportPlayerTo('center');
}

// =========================================================================
// 9. NHÃN AR HOLOGRAM NỔI TRÊN 4 ĐẢO & CLICK RAYCASTER VÀO BIỂN BÁO / MỐC
// =========================================================================
const tagsLayer = document.getElementById('island-tags-layer');
const floatingMarkers = [];

Object.values(ISLAND_DATA).forEach((isl) => {
    const card = document.createElement('div');
    card.className = 'ar-scanner-card';
    card.innerHTML = `
        <span class="ar-sub">${isl.arBadge}</span>
        <span class="ar-main">${isl.shortName}</span>
        <span class="ar-rate">${isl.arMeta}</span>
    `;
    // Bấm vào thẻ nổi trên đảo sẽ mở ngay trang web kiến thức
    card.addEventListener('click', () => openKnowledgeWeb(isl.id));
    tagsLayer.appendChild(card);

    floatingMarkers.push({
        islandId: isl.id,
        el: card,
        worldPos: new THREE.Vector3(isl.portalPos.x, 3.65, isl.portalPos.z)
    });
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointermove', (e) => {
    if (isWebModalOpen) return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const visibleTargets = clickableTargets.filter((obj) => {
        if (!obj.userData.isBillboard) return true;
        const b = billboardRefs[obj.userData.islandId];
        return b && b.group.visible && b.currentScale > 0.3;
    });
    const hits = raycaster.intersectObjects(visibleTargets, false);
    renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
});

renderer.domElement.addEventListener('pointerup', (e) => {
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist > 6 || isWebModalOpen) return;

    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const visibleTargets = clickableTargets.filter((obj) => {
        if (!obj.userData.isBillboard) return true;
        const b = billboardRefs[obj.userData.islandId];
        return b && b.group.visible && b.currentScale > 0.3;
    });
    const hits = raycaster.intersectObjects(visibleTargets, false);
    if (hits.length > 0 && hits[0].object.userData.islandId) {
        // Bấm vào biển báo 3D hoặc mốc hình thoi -> mở web kiến thức
        openKnowledgeWeb(hits[0].object.userData.islandId);
    }
});
// ========================================
// NHẠC NỀN THEO CHẾ ĐỘ HOÀNG HÔN / ĐÊM
// ========================================

const musicSunset = document.getElementById('music-sunset');
const musicNight = document.getElementById('music-night');
const musicButton = document.getElementById('btn-music-toggle');

let musicEnabled = true;

function playBackgroundMusic(night) {
    if (!musicEnabled) return;

    const currentMusic = night ? musicNight : musicSunset;
    const otherMusic = night ? musicSunset : musicNight;

    // Dừng bản nhạc của chế độ trước
    otherMusic.pause();
    otherMusic.currentTime = 0;

    // Phát bản nhạc tương ứng
    currentMusic.volume = 0.28;
    currentMusic.play().catch(error => {
        console.log("Trình duyệt chưa cho phép phát nhạc:", error);
    });
}

// Nút bật / tắt nhạc
musicButton.addEventListener('click', () => {
    musicEnabled = !musicEnabled;

    if (musicEnabled) {
        playBackgroundMusic(isNightMode);
        musicButton.textContent = '🔊';
    } else {
        musicSunset.pause();
        musicNight.pause();
        musicButton.textContent = '🔇';
    }
});
// =========================================================================
// 10. CHUYỂN CHẾ ĐỘ HOÀNG HÔN ẤM <-> ĐÊM HUYỀN ẢO
// =========================================================================
function setNightTheme(night) {
    isNightMode = night;
        // Đổi nhạc nền theo chế độ
    playBackgroundMusic(night);
    const themeIcon = document.getElementById('theme-icon');
    const themeLabel = document.getElementById('theme-label');

    if (night) {
        document.body.classList.add('night-mode');
        if (themeIcon) themeIcon.textContent = '🌙';
        if (themeLabel) themeLabel.textContent = 'Đêm huyền ảo';
        scene.fog.color.setHex(0x1e1b4b);
        hemiLight.color.setHex(0x818cf8);
        hemiLight.groundColor.setHex(0x090d16);
        hemiLight.intensity = 0.9;
        sunLight.color.setHex(0x6366f1);
        sunLight.intensity = 1.2;
        rimLight.color.setHex(0x38bdf8);
        rimLight.intensity = 1.25;
        oceanMat.color.setHex(0x1e3a8a);
        gridHelper.material.color.setHex(0x6366f1);
        gridHelper.material.opacity = 0.35;
        bloomPass.strength = 0.85;
        if (ambientParticles) ambientParticles.material.color.setHex(0x38bdf8);
        skyUniforms.topColor.value.setHex(0x070b19);
        skyUniforms.midColor.value.setHex(0x1e1b4b);
        skyUniforms.bottomColor.value.setHex(0x312e81);
    } else {
        document.body.classList.remove('night-mode');
        if (themeIcon) themeIcon.textContent = '🌅';
        if (themeLabel) themeLabel.textContent = 'Hoàng hôn ấm';
        scene.fog.color.setHex(0xd97742);
        hemiLight.color.setHex(0xffedd5);
        hemiLight.groundColor.setHex(0x9a3412);
        hemiLight.intensity = 1.2;
        sunLight.color.setHex(0xffb703);
        sunLight.intensity = 1.95;
        rimLight.color.setHex(0xfb7185);
        rimLight.intensity = 0.9;
        oceanMat.color.setHex(0x0284c7);
        gridHelper.material.color.setHex(0xfbbf24);
        gridHelper.material.opacity = 0.22;
        bloomPass.strength = 0.55;
        if (ambientParticles) ambientParticles.material.color.setHex(0xffd166);
        skyUniforms.topColor.value.setHex(0x1e3a5f);
        skyUniforms.midColor.value.setHex(0xc2593f);
        skyUniforms.bottomColor.value.setHex(0x5c2c3d);
    }
}

// =========================================================================
// 11. BẢN ĐỒ QUẦN THỂ 5 ĐẢO TƯƠNG TÁC (MINIMAP + FULLSCREEN MAP PHÍM M)
// =========================================================================
const miniCanvas = document.getElementById('minimap-canvas');
const miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
const fullMapModal = document.getElementById('fullmap-modal');
const fullMapCanvas = document.getElementById('fullmap-canvas');
const fullMapCtx = fullMapCanvas ? fullMapCanvas.getContext('2d') : null;

function toggleMinimapModal() {
    if (!fullMapModal) return;
    fullMapModal.classList.toggle('hidden');
    fullMapModal.classList.toggle('flex');
}

function drawWorldMapOnCanvas(ctx, w, h, scale) {
    if (!ctx) return;
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let r = 24; r < w / 2; r += 26) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
    ctx.lineWidth = Math.max(4, scale * 1.4);
    Object.values(ISLAND_DATA).forEach((isl) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + isl.position.x * scale, cy + isl.position.z * scale);
        ctx.stroke();
    });

    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.arc(cx, cy, 12.2 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.8 * scale, 0, Math.PI * 2);
    ctx.fill();

    Object.values(ISLAND_DATA).forEach((isl) => {
        const ix = cx + isl.position.x * scale;
        const iy = cy + isl.position.z * scale;
        ctx.fillStyle = isl.mapColor;
        ctx.beginPath();
        ctx.arc(ix, iy, isl.radius * scale, 0, Math.PI * 2);
        ctx.fill();

        const px = cx + isl.portalPos.x * scale;
        const py = cy + isl.portalPos.z * scale;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        const s = Math.max(4, scale * 1.4);
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        ctx.restore();
    });

    const plX = cx + playerContainer.position.x * scale;
    const plY = cy + playerContainer.position.z * scale;
    ctx.save();
    ctx.translate(plX, plY);
    ctx.rotate(-playerContainer.rotation.y);
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 7.5);
    ctx.lineTo(-5.5, -5.5);
    ctx.lineTo(5.5, -5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

if (fullMapCanvas) {
    fullMapCanvas.addEventListener('click', (e) => {
        const rect = fullMapCanvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;
        const cx = fullMapCanvas.width / 2;
        const cy = fullMapCanvas.height / 2;
        const scale = 4.5;

        if (Math.hypot(clickX - cx, clickY - cy) <= 12.2 * scale) {
            teleportPlayerTo('center');
            toggleMinimapModal();
            return;
        }
        for (const isl of Object.values(ISLAND_DATA)) {
            const ix = cx + isl.position.x * scale;
            const iy = cy + isl.position.z * scale;
            if (Math.hypot(clickX - ix, clickY - iy) <= isl.radius * scale) {
                teleportPlayerTo(isl.id);
                toggleMinimapModal();
                return;
            }
        }
    });
}

// =========================================================================
// 12. MỤC NHỎ: THỬ THÁCH NHÀ THÁM HIỂM (TRONG DRAWER TAB & NÚT GÓC PHẢI)
// =========================================================================
const completedChallenges = new Set();
let currentChallengeIsland = 'forest';

function renderChallengeQuiz(islandId) {
    currentChallengeIsland = islandId;
    const isl = ISLAND_DATA[islandId];
    if (!isl) return;

    document.querySelectorAll('[data-ch-island]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-ch-island') === islandId);
    });

    document.getElementById('ch-island-badge').textContent = isl.badge;
    document.getElementById('ch-question').textContent = isl.quiz.question;

    const optsEl = document.getElementById('ch-options');
    const fbEl = document.getElementById('ch-feedback');
    optsEl.innerHTML = '';
    fbEl.classList.add('hidden');

    isl.quiz.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.className = 'w-full text-left px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs sm:text-sm font-semibold text-white transition cursor-pointer';
        btn.textContent = `${String.fromCharCode(65 + idx)}. ${optText}`;
        btn.addEventListener('click', () => {
            fbEl.classList.remove('hidden');
            if (idx === isl.quiz.correctIndex) {
                btn.className = 'w-full text-left px-4 py-2.5 rounded-xl bg-emerald-500/30 border border-emerald-400 text-xs sm:text-sm font-bold text-emerald-200';
                fbEl.className = 'text-xs font-semibold p-3 rounded-xl bg-emerald-500/20 text-emerald-200 border border-emerald-400/40';
                fbEl.textContent = `🎉 ${isl.quiz.explanation}`;
                completedChallenges.add(islandId);
                const badge = document.getElementById('challenge-score-badge');
                if (badge) badge.textContent = `${completedChallenges.size}/4`;
            } else {
                btn.className = 'w-full text-left px-4 py-2.5 rounded-xl bg-rose-500/30 border border-rose-400 text-xs sm:text-sm font-bold text-rose-200';
                fbEl.className = 'text-xs font-semibold p-3 rounded-xl bg-rose-500/20 text-rose-200 border border-rose-400/40';
                fbEl.textContent = '💡 Chưa chính xác rồi, bạn hãy thử chọn một phương án khác nhé!';
            }
        });
        optsEl.appendChild(btn);
    });
}

const drawerModal = document.getElementById('bruno-drawer-modal');

function switchDrawerTab(tabName) {
    document.querySelectorAll('[data-drawer-tab]').forEach((b) => {
        b.classList.toggle('tab-btn-active', b.getAttribute('data-drawer-tab') === tabName);
    });
    document.querySelectorAll('[data-drawer-panel]').forEach((p) => {
        p.classList.toggle('hidden', p.getAttribute('data-drawer-panel') !== tabName);
    });
}

function openDrawerModal(defaultTab = 'controls', islandForChallenge = null) {
    isDrawerOpen = true;
    switchDrawerTab(defaultTab);
    if (defaultTab === 'challenge') {
        renderChallengeQuiz(islandForChallenge || nearIslandId || currentChallengeIsland);
    }
    drawerModal.classList.remove('hidden');
    drawerModal.classList.add('flex');
}

function closeDrawerModal() {
    isDrawerOpen = false;
    drawerModal.classList.add('hidden');
    drawerModal.classList.remove('flex');
}

// =========================================================================
// 13. VÒNG LẶP CẬP NHẬT CHUYỂN ĐỘNG NHÂN VẬT & BIỂN BÁO 3D
// =========================================================================
const clock = new THREE.Clock();

function updateCharacterAndMovement(dt, elapsed) {
    if (characterMixer) {
        characterMixer.update(dt);
    }

    if (isWebModalOpen || isDrawerOpen) {
        fadeToAction('Idle');
        return;
    }

    const isSprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
    const maxSpeed = isSprinting ? 12.8 : 6.8;
    const turnSpeed = 2.8 * dt;

    if (keys['KeyA'] || keys['ArrowLeft']) {
        playerContainer.rotation.y += turnSpeed;
    }
    if (keys['KeyD'] || keys['ArrowRight']) {
        playerContainer.rotation.y -= turnSpeed;
    }

    let moveInput = 0;
    if (keys['KeyW'] || keys['ArrowUp']) moveInput += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveInput -= 1;

    const targetSpeed = moveInput * maxSpeed;
    playerPhysics.currentSpeed += (targetSpeed - playerPhysics.currentSpeed) * Math.min(1, dt * 10);

    if (Math.abs(playerPhysics.currentSpeed) > 0.15) {
        const forward = new THREE.Vector3(
            Math.sin(playerContainer.rotation.y),
            0,
            Math.cos(playerContainer.rotation.y)
        );
        const step = playerPhysics.currentSpeed * dt;
        const nextX = playerContainer.position.x + forward.x * step;
        const nextZ = playerContainer.position.z + forward.z * step;

        const surfH = getWalkableSurfaceHeight(nextX, nextZ);
        if (surfH !== null) {
            const dx = nextX - playerContainer.position.x;
            const dz = nextZ - playerContainer.position.z;
            playerContainer.position.x = nextX;
            playerContainer.position.z = nextZ;
            playerPhysics.groundY = surfH;

            if (cameraFollow && !bridgeCutscene.active) {
                if (currentCameraPreset === 1) {
                    // Góc 2 (Sau lưng nhân vật): xoay mượt theo hướng nhìn nhân vật
                    const preset = CAMERA_PRESETS[1];
                    const desiredTarget = new THREE.Vector3(
                        playerContainer.position.x,
                        playerContainer.position.y + preset.targetY,
                        playerContainer.position.z
                    );
                    const desiredCam = playerContainer.position.clone().add(preset.getOffset(playerContainer.rotation.y));
                    controls.target.lerp(desiredTarget, Math.min(1, dt * 8.5));
                    camera.position.lerp(desiredCam, Math.min(1, dt * 6.5));
                } else {
                    camera.position.x += dx;
                    camera.position.z += dz;
                    controls.target.x += dx;
                    controls.target.z += dz;
                }
            }
        }

        if (isSprinting && characterActions['Run']) {
            fadeToAction('Run', 0.18);
            updatePlayerTrail(playerContainer.position);
        } else if (characterActions['Walk']) {
            fadeToAction('Walk', 0.18);
            if (Math.abs(playerPhysics.currentSpeed) > 4.5) {
                updatePlayerTrail(playerContainer.position);
            }
        }
    } else {
        fadeToAction('Idle', 0.25);
    }

    if (keys['Space'] && playerPhysics.isGrounded) {
        playerPhysics.velocityY = 8.4;
        playerPhysics.isGrounded = false;
    }

    playerPhysics.velocityY -= 22.0 * dt;
    playerContainer.position.y += playerPhysics.velocityY * dt;

    if (playerContainer.position.y <= playerPhysics.groundY) {
        playerContainer.position.y = playerPhysics.groundY;
        playerPhysics.velocityY = 0;
        playerPhysics.isGrounded = true;
    }

    footHalo.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.06);

    // Té nước khi nhân vật đi/chạy/nhảy vào hồ nước trên Đảo Nước
    splashCooldown = Math.max(0, splashCooldown - dt);
    if (isInsideSouthLake(playerContainer.position.x, playerContainer.position.z) && playerContainer.position.y <= 0.85) {
        if (Math.abs(playerPhysics.currentSpeed) > 0.35 && splashCooldown <= 0) {
            const intensity = Math.abs(playerPhysics.currentSpeed) > 8.5 ? 1.35 : 0.95;
            spawnWaterSplash(playerContainer.position.x, 0.72, playerContainer.position.z, intensity);
            splashCooldown = Math.abs(playerPhysics.currentSpeed) > 8.5 ? 0.14 : 0.24;
        }
    }

    // Kiểm tra đi qua cầu sang đảo để kích hoạt hiệu ứng cắt cảnh điện ảnh
    const locState = getPlayerBridgeOrIslandState(playerContainer.position.x, playerContainer.position.z);
    if (locState) {
        if (locState.type === 'bridge') {
            const b = locState.bridge;
            // Kích hoạt cắt cảnh khi bắt đầu bước vào giữa nhịp cầu (along >= 12.2)
            if (locState.along >= 12.2 && bridgeCutscene.lastBridgeDir !== b.dir && !bridgeCutscene.active) {
                bridgeCutscene.lastBridgeDir = b.dir;
                const isl = ISLAND_DATA[b.islandId];
                const goingToIsland = bridgeCutscene.lastZoneKey === 'center';

                if (goingToIsland && isl) {
                    // Máy quay lia góc rộng điện ảnh ôm trọn cây cầu và toàn cảnh hòn đảo đích
                    const focus = new THREE.Vector3(
                        isl.position.x * 0.85,
                        2.2,
                        isl.position.z * 0.85
                    );
                    const sideSign = b.ax !== 0 ? b.ax : b.az;
                    const camEnd = new THREE.Vector3(
                        isl.position.x * 0.62 + (b.az !== 0 ? 13.5 * sideSign : -6.5 * b.ax),
                        12.8,
                        isl.position.z * 0.62 + (b.ax !== 0 ? 13.5 * sideSign : -6.5 * b.az)
                    );
                    triggerBridgeCutscene(
                        isl.shortName.toUpperCase(),
                        `${isl.badge} · QUA CẦU KẾT NỐI`,
                        focus,
                        camEnd
                    );
                } else if (!goingToIsland) {
                    // Quay về Quảng trường Trung tâm
                    const focus = new THREE.Vector3(0, 1.8, 0);
                    const camEnd = new THREE.Vector3(
                        -b.ax * 14.5 + b.az * 9.5,
                        14.0,
                        -b.az * 14.5 + b.ax * 9.5
                    );
                    triggerBridgeCutscene(
                        'QUẢNG TRƯỜNG TRUNG TÂM',
                        'TRỞ VỀ ĐIỂM XUẤT PHÁT · 5 ĐẢO TRI THỨC',
                        focus,
                        camEnd
                    );
                }
            }
        } else if (locState.type === 'zone') {
            bridgeCutscene.lastZoneKey = locState.zoneKey;
            bridgeCutscene.lastBridgeDir = null;
        }
    }

    // Cập nhật chuyển động máy quay mượt mà trong suốt thời gian cắt cảnh
    if (bridgeCutscene.active) {
        bridgeCutscene.timer += dt;
        const rawT = Math.min(1, bridgeCutscene.timer / bridgeCutscene.duration);
        // Đường cong mượt easeInOutCubic
        const easeT = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

        camera.position.lerpVectors(bridgeCutscene.startCamPos, bridgeCutscene.endCamPos, easeT);
        controls.target.lerpVectors(bridgeCutscene.startTarget, bridgeCutscene.endTarget, easeT);

        // Khi kết thúc cắt cảnh, trả máy quay êm ái về góc nhìn hiện tại quanh nhân vật
        if (rawT >= 1) {
            stopBridgeCutscene();
            applyCameraPreset(currentCameraPreset, false);
        }
    }

    // Kiểm tra khoảng cách tới 4 đảo để tự động hiện Biển báo 3D như Hình 3 & 4
    let foundNearId = null;
    for (const isl of Object.values(ISLAND_DATA)) {
        const distPortal = Math.hypot(
            playerContainer.position.x - isl.portalPos.x,
            playerContainer.position.z - isl.portalPos.z
        );
        const distIslandCenter = Math.hypot(
            playerContainer.position.x - isl.position.x,
            playerContainer.position.z - isl.position.z
        );
        if (distPortal < 6.5 || distIslandCenter < 9.5) {
            foundNearId = isl.id;
            break;
        }
    }

    if (foundNearId !== nearIslandId) {
        nearIslandId = foundNearId;
        if (!foundNearId) {
            dismissedIslandId = null;
        }
        syncBillboardBarUI();
    }
}

function updateEnvironmentAnimations(elapsed, dt) {
const gust = Math.sin(elapsed * 0.9) * 0.5 + 0.5;

    customSceneRefs.forestTreeWind.forEach((item) => {
        const swayX = Math.sin(elapsed * 2.4 + item.phase) * (0.042 + gust * 0.048);
        const swayZ = Math.cos(elapsed * 3.0 + item.phase * 1.3) * (0.032 + gust * 0.036);
        item.mesh.rotation.x = item.baseRotX + swayX;
        item.mesh.rotation.z = item.baseRotZ + swayZ;
    });

    dynamicWorldRefs.worldTreesWind.forEach((item) => {
        const swayX = Math.sin(elapsed * 2.2 + item.phase) * (0.032 + gust * 0.036);
        const swayZ = Math.cos(elapsed * 2.7 + item.phase * 1.2) * (0.026 + gust * 0.030);
        item.mesh.rotation.x = item.baseRotX + swayX;
        item.mesh.rotation.z = item.baseRotZ + swayZ;
    });
    // Các hành tinh trôi nhẹ và tự quay quanh trục trên Đảo Bầu trời & Khí hậu.
    customSceneRefs.floatingCelestials.forEach((item) => {
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 0.8 + item.phase) * 0.42;
        item.mesh.position.x = item.baseX + Math.sin(elapsed * 0.32 + item.phase) * 0.22;
        item.mesh.rotation.y += dt * item.speed;
    });
    customSceneRefs.floatingStars.forEach((item) => {
        item.mesh.position.y = item.baseY + Math.sin(elapsed * item.speed + item.phase) * 0.24;
        item.mesh.rotation.y += dt * 0.55;
        const pulse = 0.88 + (Math.sin(elapsed * 2.4 + item.phase) + 1) * 0.12;
        item.mesh.scale.setScalar(pulse);
    });
    customSceneRefs.waterLilies.forEach((item) => {
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 1.4 + item.phase) * 0.035;
    });

    // Cập nhật hoạt ảnh bung/thu gọn Biển báo 3D trên 4 đảo
    Object.values(ISLAND_DATA).forEach((isl) => {
        const b = billboardRefs[isl.id];
        if (!b) return;
        const shouldShow = nearIslandId === isl.id && dismissedIslandId !== isl.id;
        const goalScale = shouldShow ? 1.0 : 0.001;
        b.currentScale = THREE.MathUtils.lerp(b.currentScale, goalScale, Math.min(1, dt * 8));

        if (b.currentScale > 0.02) {
            b.group.visible = true;
            b.group.scale.setScalar(b.currentScale);
            // Hướng nhẹ về phía camera để luôn dễ đọc chữ như Hình 3 & 4
            b.group.lookAt(camera.position.x, b.group.position.y + 0.6, camera.position.z);
        } else {
            b.group.visible = false;
        }
    });

    if (dynamicWorldRefs.windmillBlades) {
        dynamicWorldRefs.windmillBlades.rotation.x += dt * 1.85;
    }

    // Chuyển động sinh vật cute trên Đảo Sinh Vật
    cuteCreatures.forEach((c) => {
        const t = elapsed * c.speed + c.phase;
        const nextT = t + 0.06;
        const x = c.cx + Math.cos(t) * c.rx;
        const z = c.cz + Math.sin(t) * c.rz;
        const nx = c.cx + Math.cos(nextT) * c.rx;
        const nz = c.cz + Math.sin(nextT) * c.rz;
        const hopY = c.hop ? Math.abs(Math.sin(t * 4.5)) * 0.16 : Math.abs(Math.sin(t * 6.0)) * 0.04;

        c.mesh.position.set(x, 0.82 + hopY, z);
        c.mesh.lookAt(nx, 0.82 + hopY, nz);
    });

    cuteButterflies.forEach((b, idx) => {
        const t = elapsed * b.speed + b.phase;
        const nextT = t + 0.08;
        const x = b.cx + Math.cos(t) * b.radius;
        const z = b.cz + Math.sin(t * 1.3) * b.radius;
        const y = b.baseY + Math.sin(elapsed * 2.5 + idx) * 0.28;
        b.group.position.set(x, y, z);
        b.group.lookAt(
            b.cx + Math.cos(nextT) * b.radius,
            y,
            b.cz + Math.sin(nextT * 1.3) * b.radius
        );
        const flap = Math.sin(elapsed * 18.0 + idx) * 0.65;
        b.leftW.rotation.y = flap;
        b.rightW.rotation.y = -flap;
    });

    // Cập nhật giọt nước bắn & gợn sóng hồ nước
    for (let i = waterSplashDrops.length - 1; i >= 0; i--) {
        const d = waterSplashDrops[i];
        d.age += dt;
        if (d.age >= d.maxAge) {
            scene.remove(d.mesh);
            d.mesh.material.dispose();
            waterSplashDrops.splice(i, 1);
            continue;
        }
        d.vel.y -= 9.8 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.material.opacity = 0.9 * (1 - d.age / d.maxAge);
    }

    for (let i = waterRippleRings.length - 1; i >= 0; i--) {
        const r = waterRippleRings[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
            scene.remove(r.mesh);
            r.mesh.geometry.dispose();
            r.mesh.material.dispose();
            waterRippleRings.splice(i, 1);
            continue;
        }
        const progress = r.age / r.maxAge;
        r.mesh.scale.setScalar(1 + progress * 3.8);
        r.mesh.material.opacity = 0.85 * (1 - progress);
    }

    if (dynamicWorldRefs.observatoryDome) {
        dynamicWorldRefs.observatoryDome.rotation.y = Math.sin(elapsed * 0.5) * 0.65;
    }

    if (dynamicWorldRefs.hotAirBalloon) {
        dynamicWorldRefs.hotAirBalloon.position.y = 5.8 + Math.sin(elapsed * 1.3) * 0.45;
        dynamicWorldRefs.hotAirBalloon.rotation.y += dt * 0.25;
    }

    if (dynamicWorldRefs.boat) {
        dynamicWorldRefs.boat.position.y = 0.98 + Math.sin(elapsed * 2.2) * 0.05;
        dynamicWorldRefs.boat.rotation.z = Math.sin(elapsed * 1.8) * 0.05;
    }

    dynamicWorldRefs.islandDiamonds.forEach((d, idx) => {
        d.mesh.rotation.y += dt * 1.8;
        d.mesh.position.y = d.baseY + Math.sin(elapsed * 2.6 + idx) * 0.18;
    });

    dynamicWorldRefs.clouds.forEach((c) => {
        c.mesh.position.y = c.baseY + Math.sin(elapsed * 0.8 + c.phase) * 0.25;
    });

    grassWindUniforms.uTime.value = elapsed;

    dynamicWorldRefs.birds.forEach((b, idx) => {
        const ang = elapsed * b.speed + b.offset;
        const nextAng = ang + 0.05;
        const curX = Math.cos(ang) * b.radius;
        const curZ = Math.sin(ang) * b.radius;
        const curY = b.height + Math.sin(elapsed * 2.1 + idx) * 0.45;

        b.group.position.set(curX, curY, curZ);
        b.group.lookAt(
            Math.cos(nextAng) * b.radius,
            curY + Math.cos(elapsed * 2.1 + idx) * 0.06,
            Math.sin(nextAng) * b.radius
        );

        const flap = Math.sin(elapsed * 11.0 + idx * 1.7) * 0.45;
        if (b.leftWing) b.leftWing.rotation.z = b.leftBaseZ + flap;
        if (b.rightWing) b.rightWing.rotation.z = b.rightBaseZ - flap;
    });

    windRibbons.forEach((w, idx) => {
        w.angle += dt * w.speed;
        w.mesh.position.x = Math.cos(w.angle) * w.radius;
        w.mesh.position.z = Math.sin(w.angle) * w.radius;
        w.mesh.position.y = w.baseY + Math.sin(elapsed * 1.5 + idx) * 0.35;
        w.mesh.rotation.y = -w.angle;
    });

    if (ambientParticles) {
        const attr = ambientParticles.geometry.attributes.position;
        for (let i = 0; i < ambientParticleData.length; i++) {
            const pd = ambientParticleData[i];
            pd.y += pd.speedY * dt;
            if (pd.y > 16) pd.y = 1.0;
            attr.setXYZ(
                i,
                pd.x + Math.sin(elapsed * pd.drift + pd.phase) * 0.9,
                pd.y,
                pd.z + Math.cos(elapsed * pd.drift + pd.phase) * 0.9
            );
        }
        attr.needsUpdate = true;
    }

    const oPos = oceanGeo.attributes.position;
    for (let i = 0; i < oPos.count; i++) {
        const ox = oPos.getX(i);
        const oz = oPos.getZ(i);
        oPos.setY(i, oceanBaseY[i] + Math.sin(ox * 0.08 + elapsed * 1.4) * 0.35 + Math.cos(oz * 0.08 + elapsed * 1.1) * 0.35);
    }
    oPos.needsUpdate = true;

    // Cập nhật vị trí nhãn AR Hologram nổi trên 4 đảo
    const projVec = new THREE.Vector3();
    floatingMarkers.forEach((m) => {
        if (isWebModalOpen) {
            m.el.style.opacity = '0';
            return;
        }
        const isBoardVisible = nearIslandId === m.islandId && dismissedIslandId !== m.islandId;
        projVec.copy(m.worldPos);
        if (isBoardVisible) projVec.y += 1.65;
        projVec.project(camera);

        if (projVec.z > 1) {
            m.el.style.opacity = '0';
        } else {
            const sx = (projVec.x * 0.5 + 0.5) * window.innerWidth;
            const sy = (-(projVec.y * 0.5) + 0.5) * window.innerHeight;
            m.el.style.opacity = isBoardVisible ? '1' : '0.86';
            m.el.style.left = `${sx}px`;
            m.el.style.top = `${sy}px`;
        }
    });
}

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    updateCharacterAndMovement(dt, elapsed);
    updateEnvironmentAnimations(elapsed, dt);

    drawWorldMapOnCanvas(miniCtx, miniCanvas.width, miniCanvas.height, 1.95);
    if (!fullMapModal.classList.contains('hidden')) {
        drawWorldMapOnCanvas(fullMapCtx, fullMapCanvas.width, fullMapCanvas.height, 4.5);
    }

    controls.update();
    composer.render();
}

// =========================================================================
// 14. KHỞI CHẠY & GÁN SỰ KIỆN GIAO DIỆN
// =========================================================================
function bindUIEvents() {
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
        setNightTheme(!isNightMode);
    });

    document.getElementById('btn-minimap-open')?.addEventListener('click', toggleMinimapModal);
    document.getElementById('btn-close-fullmap')?.addEventListener('click', toggleMinimapModal);
    document.getElementById('minimap-widget')?.addEventListener('click', toggleMinimapModal);

    document.getElementById('btn-respawn')?.addEventListener('click', respawnAtCenter);

    document.getElementById('btn-camera-follow')?.addEventListener('click', () => {
        cameraFollow = !cameraFollow;
        const dot = document.getElementById('follow-dot');
        if (dot) {
            dot.className = cameraFollow
                ? 'w-2 h-2 rounded-full bg-emerald-400'
                : 'w-2 h-2 rounded-full bg-slate-500';
        }
    });

    document.getElementById('btn-camera-angle')?.addEventListener('click', () => {
        stopBridgeCutscene();
        applyCameraPreset(currentCameraPreset + 1, false);
    });

    // Thanh điều khiển Biển báo 3D ở đáy (giống Hình 4)
    document.getElementById('bbPrev')?.addEventListener('click', () => {
        if (nearIslandId) changeBillboardSlide(nearIslandId, -1);
    });
    document.getElementById('bbNext')?.addEventListener('click', () => {
        if (nearIslandId) changeBillboardSlide(nearIslandId, 1);
    });
    document.getElementById('bbOpenPage')?.addEventListener('click', () => {
        if (nearIslandId) openKnowledgeWeb(nearIslandId);
    });
    document.getElementById('bbChallenge')?.addEventListener('click', () => {
        openDrawerModal('challenge', nearIslandId || 'forest');
    });
    document.getElementById('bbExit')?.addEventListener('click', () => {
        if (nearIslandId) {
            dismissedIslandId = nearIslandId;
            syncBillboardBarUI();
        }
    });

    // Nút mở mục nhỏ Thử thách nhà thám hiểm trên thanh công cụ
    document.getElementById('btn-open-challenge')?.addEventListener('click', () => {
        openDrawerModal('challenge', nearIslandId || currentChallengeIsland);
    });

    // Bảng Menu đa tab
    document.getElementById('btn-open-menu')?.addEventListener('click', () => {
        openDrawerModal('controls');
    });
    document.getElementById('btn-close-drawer')?.addEventListener('click', closeDrawerModal);

    document.querySelectorAll('[data-drawer-tab]').forEach((tabBtn) => {
        tabBtn.addEventListener('click', () => {
            const target = tabBtn.getAttribute('data-drawer-tab');
            switchDrawerTab(target);
            if (target === 'challenge') {
                renderChallengeQuiz(nearIslandId || currentChallengeIsland);
            }
        });
    });

    document.querySelectorAll('[data-ch-island]').forEach((pill) => {
        pill.addEventListener('click', () => {
            renderChallengeQuiz(pill.getAttribute('data-ch-island'));
        });
    });

    document.querySelectorAll('[data-tp]').forEach((btn) => {
        btn.addEventListener('click', () => {
            teleportPlayerTo(btn.getAttribute('data-tp'));
            closeDrawerModal();
        });
    });

    document.getElementById('closePanel')?.addEventListener('click', closeKnowledgeWeb);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

async function initApp() {
    bindUIEvents();
    renderChallengeQuiz('forest');
    const statusText = document.getElementById('loader-status');
    try {
        if (statusText) statusText.textContent = 'Đang tải quần thể 5 đảo Low-Poly (.GLB)...';
        await loadCustomWorldGLB();

        if (statusText) statusText.textContent = 'Đang tải cây 3D, hoa súng và các hành tinh...';
        await loadUserNatureAndSpaceModels();

        if (statusText) statusText.textContent = 'Đang tải nhân vật thám hiểm & hoạt ảnh (.GLB)...';
        await loadCustomCharacterGLB();

        const loaderOverlay = document.getElementById('loader-overlay');
        if (loaderOverlay) loaderOverlay.classList.add('hidden-loader');

        animate();
    } catch (err) {
        console.error('Lỗi tải mô hình 3D:', err);
        if (statusText) {
            statusText.innerHTML = 'Không thể tải file .GLB qua giao thức <code>file://</code>. Hãy mở bằng <strong>VS Code Live Server</strong> (<code>http://127.0.0.1:5500</code>)!';
        }
    }
}

initApp();
