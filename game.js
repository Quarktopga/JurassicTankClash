// =========================
// FILE 4 : game.js
// =========================

import * as THREE from "three";

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { CONFIG } from "./config.js";

//////////////////////////////////////////////////////
// BASIC
//////////////////////////////////////////////////////

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87ceeb);

const renderer = new THREE.WebGLRenderer({
    antialias:true
});

renderer.outputColorSpace =
    THREE.SRGBColorSpace;

renderer.toneMappingExposure = 1.25;

renderer.setSize(window.innerWidth,window.innerHeight);

renderer.shadowMap.enabled = true;

renderer.setScissorTest(true);

document.body.appendChild(renderer.domElement);

const clock = new THREE.Clock();

//////////////////////////////////////////////////////
// CAMERAS
//////////////////////////////////////////////////////

const cameraLeft = new THREE.PerspectiveCamera(
    70,
    (window.innerWidth/2)/window.innerHeight,
    0.1,
    2000
);

const cameraRight = new THREE.PerspectiveCamera(
    70,
    (window.innerWidth/2)/window.innerHeight,
    0.1,
    2000
);

//////////////////////////////////////////////////////
// LIGHTS
//////////////////////////////////////////////////////

scene.add(new THREE.AmbientLight(0xffffff,2.4));

const skyLight =
    new THREE.HemisphereLight(
        0xdff5ff,
        0xb6d18a,
        1.6
    );

scene.add(skyLight);

const sun = new THREE.DirectionalLight(0xffffff,3.2);

sun.position.set(100,200,100);

sun.castShadow = true;

scene.add(sun);

const fillLight =
    new THREE.DirectionalLight(
        0xffffff,
        1.2
    );

fillLight.position.set(-120,80,-80);

scene.add(fillLight);

//////////////////////////////////////////////////////
// GROUND
//////////////////////////////////////////////////////

const ground = new THREE.Mesh(

    new THREE.PlaneGeometry(
        CONFIG.mapSize,
        CONFIG.mapSize
    ),

    new THREE.MeshStandardMaterial({
        color:0x547d45
    })
);

ground.rotation.x = -Math.PI/2;

ground.receiveShadow = true;

scene.add(ground);

//////////////////////////////////////////////////////
// LOADER
//////////////////////////////////////////////////////

const loader = new GLTFLoader();

//////////////////////////////////////////////////////
// STATE
//////////////////////////////////////////////////////

const keys = {};

const bullets = [];

const explosions = [];

const trees = [];

const gifts = [];

const powers = [];

const boots = [];

const dinos = [];

const tankStartPositions = [

    new THREE.Vector3(-40,0,0),

    new THREE.Vector3(40,0,0)

];

let leftTank;
let rightTank;

let burnedTreeTemplate;

let burnedTreeTemplateLoading = false;

let guardTemplate;

let guardTemplateLoading = false;

let gameStarted = false;

let gameOver = false;

// Options read from the UI or config defaults
let OPTION_freeMode = CONFIG.defaultFreeMode;
let OPTION_soloMode = CONFIG.defaultSoloMode;
let OPTION_infiniteAmmo = CONFIG.defaultInfiniteAmmo;
let OPTION_infiniteUltra = CONFIG.defaultInfiniteUltra;

// Ajout des compteurs de dinos tués
let dinoKillsLeft = 0;
let dinoKillsRight = 0;

//////////////////////////////////////////////////////
// EVENTS
//////////////////////////////////////////////////////

window.addEventListener("keydown",(e)=>{

    keys[e.key.toLowerCase()] = true;

    if(e.key === "Escape"){

        closeHelpMenu();
    }

    if(e.key.toLowerCase() === "a"){

        shoot(leftTank,0.5);
    }

    if(e.key.toLowerCase() === "e"){

        shoot(leftTank,1);
    }

    if(e.key.toLowerCase() === "d"){

        shootUltraBomb(leftTank);
    }

    if(e.key.toLowerCase() === "x"){

        toggleHelpMenu("left");
    }

    if(e.key === "1"){

        shoot(rightTank,0.5);
    }

    if(e.key === "2"){

        shoot(rightTank,1);
    }

    if(e.key === "3"){

        shootUltraBomb(rightTank);
    }

    if(e.key === "0"){

        toggleHelpMenu("right");
    }

    if (OPTION_soloMode) {
        if (e.key === "1") {
            shoot(leftTank, 0.5);
        }
        if (e.key === "2") {
            shoot(leftTank, 1);
        }
        if (e.key === "3") {
            shootUltraBomb(leftTank);
        }
        if (e.key === "0") {
            toggleHelpMenu("left");
        }
    }

});

window.addEventListener("keyup",(e)=>{
    keys[e.key.toLowerCase()] = false;
});

//////////////////////////////////////////////////////
// START GAME
//////////////////////////////////////////////////////

document.getElementById("startGame")
.addEventListener("click",()=>{

    const leftChoice =
        document.getElementById("tankLeft").value;

    const rightChoice =
        document.getElementById("tankRight").value;

    startGame(leftChoice,rightChoice);

});

document.getElementById("restartGame")
.addEventListener("click",()=>{

    window.location.reload();

});

document.getElementById("closeHelp")
.addEventListener("click",()=>{

    closeHelpMenu();

});

// Reveal advanced options only after Free Mode is checked
try{
    const freeCheckbox = document.getElementById("freeMode");
    const advanced = document.getElementById("advancedOptions");
    if(freeCheckbox && advanced){
        freeCheckbox.addEventListener("change",(e)=>{
            advanced.style.display = e.target.checked ? "flex" : "none";
        });
    }
}catch(e){}

setupTankPreviews();

setupTankThumbnails();

function toggleHelpMenu(player){

    const menu =
        document.getElementById("helpMenu");

    if(
        menu.style.display === "flex" &&
        menu.dataset.player === player
    ){

        closeHelpMenu();

        return;
    }

    menu.dataset.player = player;

    menu.style.display = "flex";
}

function closeHelpMenu(){

    document
    .getElementById("helpMenu")
    .style.display = "none";
}

//////////////////////////////////////////////////////
// MENU PREVIEWS
//////////////////////////////////////////////////////

function setupTankPreviews(){

    createTankPreview(
        document.getElementById("previewLeft"),
        document.getElementById("tankLeft")
    );

    createTankPreview(
        document.getElementById("previewRight"),
        document.getElementById("tankRight")
    );
}

function createTankPreview(canvas,select){

    const previewScene =
        new THREE.Scene();

    previewScene.background =
        new THREE.Color(0xbfdbfe);

    previewScene.add(
        new THREE.AmbientLight(
            0xffffff,
            2
        )
    );

    const previewLight =
        new THREE.DirectionalLight(
            0xffffff,
            2.5
        );

    previewLight.position.set(3,5,4);

    previewScene.add(previewLight);

    const previewCamera =
        new THREE.PerspectiveCamera(
            45,
            canvas.width / canvas.height,
            0.1,
            100
        );

    previewCamera.position.set(0,2.8,7);

    previewCamera.lookAt(0,1,0);

    const previewRenderer =
        new THREE.WebGLRenderer({
            canvas,
            antialias:true,
            alpha:false
        });

    previewRenderer.outputColorSpace =
        THREE.SRGBColorSpace;

    previewRenderer.setSize(
        canvas.width,
        canvas.height,
        false
    );

    let currentModel;

    let loadId = 0;

    function loadPreview(){

        loadId++;

        const currentLoadId = loadId;

        if(currentModel){

            previewScene.remove(currentModel);
        }

        loader.load("./"+select.value,(gltf)=>{

            if(currentLoadId !== loadId) return;

            currentModel = gltf.scene;

            currentModel.scale.setScalar(1);

            const box =
                new THREE.Box3()
                .setFromObject(currentModel);

            const center =
                box.getCenter(new THREE.Vector3());

            currentModel.position.sub(center);

            const size =
                box.getSize(new THREE.Vector3());

            const maxSize =
                Math.max(size.x,size.y,size.z);

            currentModel.scale.setScalar(
                3 / maxSize
            );

            currentModel.rotation.y =
                Math.PI * 1.75;

            previewScene.add(currentModel);

            previewRenderer.render(
                previewScene,
                previewCamera
            );

        });
    }

    select.addEventListener(
        "change",
        loadPreview
    );

    loadPreview();
}

function setupTankThumbnails(){

    const files = [
        "char1.glb",
        "char2.glb",
        "char3.glb",
        "char4.glb",
        "char5.glb"
    ];

    files.forEach((file,index)=>{

        renderTankThumbnail(
            file,
            document.getElementById(
                "thumbChar" + (index + 1)
            )
        );

    });
}

function renderTankThumbnail(file,img){

    const canvas =
        document.createElement("canvas");

    canvas.width = 176;

    canvas.height = 116;

    const thumbRenderer =
        new THREE.WebGLRenderer({
            canvas,
            antialias:true,
            preserveDrawingBuffer:true
        });

    thumbRenderer.outputColorSpace =
        THREE.SRGBColorSpace;

    thumbRenderer.setSize(
        canvas.width,
        canvas.height,
        false
    );

    const thumbScene =
        new THREE.Scene();

    thumbScene.background =
        new THREE.Color(0xbfdbfe);

    thumbScene.add(
        new THREE.AmbientLight(
            0xffffff,
            2
        )
    );

    const thumbLight =
        new THREE.DirectionalLight(
            0xffffff,
            2.4
        );

    thumbLight.position.set(3,5,4);

    thumbScene.add(thumbLight);

    const thumbCamera =
        new THREE.PerspectiveCamera(
            45,
            canvas.width / canvas.height,
            0.1,
            100
        );

    thumbCamera.position.set(0,2.8,7);

    thumbCamera.lookAt(0,1,0);

    loader.load("./"+file,(gltf)=>{

        const model = gltf.scene;

        const box =
            new THREE.Box3()
            .setFromObject(model);

        const center =
            box.getCenter(new THREE.Vector3());

        model.position.sub(center);

        const size =
            box.getSize(new THREE.Vector3());

        model.scale.setScalar(
            3 / Math.max(size.x,size.y,size.z)
        );

        model.rotation.y =
            Math.PI * 1.75;

        thumbScene.add(model);

        thumbRenderer.render(
            thumbScene,
            thumbCamera
        );

        img.src =
            canvas.toDataURL("image/png");

        thumbRenderer.dispose();

    });
}

//////////////////////////////////////////////////////
// START
//////////////////////////////////////////////////////

function startGame(leftFile,rightFile){

    document.getElementById(
        "selectionScreen"
    ).style.display = "none";

    // Read UI options (fall back to config defaults)
    try{
        const playersMode = document.getElementById("playersMode").value;
        OPTION_soloMode = playersMode === "solo";
    }catch(e){}

    try{
        OPTION_freeMode = document.getElementById("freeMode").checked;
    }catch(e){}

    try{
        OPTION_infiniteAmmo = document.getElementById("infiniteAmmo").checked;
    }catch(e){}

    try{
        OPTION_infiniteUltra = document.getElementById("infiniteUltra").checked;
    }catch(e){}

    // Left player always
    loadTank(
        leftFile,
        tankStartPositions[0].x,
        0,
        true
    );

    // Right player only if not solo
    if(!OPTION_soloMode){
        loadTank(
            rightFile,
            tankStartPositions[1].x,
            Math.PI,
            false
        );
    } else {
        // ensure rightTank is null in solo mode
        rightTank = null;
    }

    // Toggle solo-mode CSS class on body for HUD/layout
    try{
        if(OPTION_soloMode){
            document.body.classList.add("solo-mode");
            // Masquer la barre centrale
            const divider = document.querySelector('.divider');
            if (divider) divider.style.display = 'none';
            // Adapter la caméra pour plein écran
            cameraLeft.aspect = window.innerWidth / window.innerHeight;
            cameraLeft.updateProjectionMatrix();
        }else{
            document.body.classList.remove("solo-mode");
            const divider = document.querySelector('.divider');
            if (divider) divider.style.display = '';
            cameraLeft.aspect = (window.innerWidth / 2) / window.innerHeight;
            cameraLeft.updateProjectionMatrix();
            cameraRight.aspect = (window.innerWidth / 2) / window.innerHeight;
            cameraRight.updateProjectionMatrix();
        }
    }catch(e){}

    loadBurnedTreeTemplate();

    loadGuardTemplate();

    generateTrees();

    generateGifts();

    generatePowers();

    generateBoots();

    generateDinos();

    gameStarted = true;

    gameOver = false;
}

//////////////////////////////////////////////////////
// LOAD TANK
//////////////////////////////////////////////////////

function loadTank(file,x,rot,isLeft){

    loader.load("./"+file,(gltf)=>{

        const tank = gltf.scene;

        tank.scale.setScalar(
            CONFIG.tankScale
        );

        tank.position.set(x,2,0);

        tank.rotation.y = rot;

        tank.userData = {

            ammo:CONFIG.maxAmmo,

            bombs:0,

            speedBoostUntil:0,

            dinoPenaltyUntil:0,

            guard:null,

            isLeft

        };

        tank.traverse((o)=>{
            if(o.isMesh){
                o.castShadow = true;
            }
        });

        scene.add(tank);

        if(isLeft){
            leftTank = tank;
        }
        else{
            rightTank = tank;
        }

    });

}

//////////////////////////////////////////////////////
// RANDOM POSITION
//////////////////////////////////////////////////////

function randomPosition(){

    return new THREE.Vector3(

        (Math.random()-0.5)*
        CONFIG.mapSize*0.9,

        0,

        (Math.random()-0.5)*
        CONFIG.mapSize*0.9

    );

}

function isPositionClear(pos,radius){

    const tanks = [
        leftTank,
        rightTank
    ];

    for(const tank of tanks){

        if(
            tank &&
            pos.distanceTo(tank.position) <
            radius + 8
        ){

            return false;
        }

    }

    if(!isAwayFromTankStarts(pos,radius)){

        return false;
    }

    for(const tree of trees){

        const treeRadius =
            tree.userData.colliderRadius || 3;

        if(
            pos.distanceTo(tree.position) <
            radius + treeRadius
        ){

            return false;
        }

    }

    for(const dino of dinos){

        if(
            pos.distanceTo(dino.position) <
            radius +
            dino.userData.colliderRadius
        ){

            return false;
        }

    }

    return true;
}

function isAwayFromTankStarts(pos,radius){

    for(const startPosition of tankStartPositions){

        if(
            pos.distanceTo(startPosition) <
            radius + CONFIG.tankSpawnClearance
        ){

            return false;
        }

    }

    return true;
}

function randomOpenPosition(radius){

    for(let i=0;i<80;i++){

        const pos = randomPosition();

        if(isPositionClear(pos,radius)){

            return pos;
        }

    }

    for(let i=0;i<80;i++){

        const pos = randomPosition();

        if(isAwayFromTankStarts(pos,radius)){

            return pos;
        }

    }

    return new THREE.Vector3(
        0,
        0,
        CONFIG.tankSpawnClearance + radius + 30
    );
}

function placeOnGround(obj){

    const box =
        new THREE.Box3()
        .setFromObject(obj);

    obj.position.y -= box.min.y;
}

//////////////////////////////////////////////////////
// TREES
//////////////////////////////////////////////////////

function loadBurnedTreeTemplate(){

    if(
        burnedTreeTemplate ||
        burnedTreeTemplateLoading
    ) return;

    burnedTreeTemplateLoading = true;

    loader.load("./burnedtree.glb",(gltf)=>{

        burnedTreeTemplate = gltf.scene;

        burnedTreeTemplateLoading = false;

        burnedTreeTemplate.traverse((o)=>{

            if(o.isMesh){

                o.castShadow = true;

                o.receiveShadow = true;
            }

        });

    });
}

function generateTrees(){

    for(let i=0;i<CONFIG.trees;i++){

        loader.load("./tree.glb",(gltf)=>{

            const tree = gltf.scene;

            //////////////////////////////////////////////////////
            // SCALE
            //////////////////////////////////////////////////////

            const scale =
                3 + Math.random()*2;

            tree.scale.setScalar(scale);

            //////////////////////////////////////////////////////
            // POSITION
            //////////////////////////////////////////////////////

            const treeRadius =
                scale * 0.3;

            const pos =
                randomOpenPosition(treeRadius);

            tree.position.copy(pos);

            //////////////////////////////////////////////////////
            // IMPORTANT :
            // évite que l'arbre s'enfonce
            //////////////////////////////////////////////////////

            const box =
                new THREE.Box3()
                .setFromObject(tree);

            const minY = box.min.y;

            tree.position.y -= minY;

            //////////////////////////////////////////////////////
            // ROTATION
            //////////////////////////////////////////////////////

            tree.rotation.y =
                Math.random() * Math.PI * 2;

            //////////////////////////////////////////////////////
            // SHADOWS
            //////////////////////////////////////////////////////

            tree.traverse((o)=>{

                if(o.isMesh){

                    o.castShadow = true;

                    o.receiveShadow = true;
                }

            });

            //////////////////////////////////////////////////////
            // COLLISION DATA
            //////////////////////////////////////////////////////

            tree.userData.colliderRadius =
                treeRadius;

            //////////////////////////////////////////////////////
            // ADD
            //////////////////////////////////////////////////////

            scene.add(tree);

            trees.push(tree);

        });

    }

}

function burnTree(tree){

    if(tree.userData.burned){

        return;
    }

    tree.userData.burned = true;

    const applyBurnedTree = ()=>{

        if(!burnedTreeTemplate) return;

        const burnedTree =
            burnedTreeTemplate.clone(true);

        burnedTree.scale.copy(
            tree.scale
        );

        burnedTree.rotation.copy(
            tree.rotation
        );

        burnedTree.position.set(
            tree.position.x,
            0,
            tree.position.z
        );

        placeOnGround(burnedTree);

        burnedTree.userData.colliderRadius =
            tree.userData.colliderRadius;

        burnedTree.userData.burned = true;

        burnedTree.traverse((o)=>{

            if(o.isMesh){

                o.castShadow = true;

                o.receiveShadow = true;
            }

        });

        const index =
            trees.indexOf(tree);

        if(index !== -1){

            trees[index] = burnedTree;
        }

        scene.remove(tree);

        scene.add(burnedTree);
    };

    if(burnedTreeTemplate){

        applyBurnedTree();

        return;
    }

    loader.load("./burnedtree.glb",(gltf)=>{

        burnedTreeTemplate = gltf.scene;

        burnedTreeTemplate.traverse((o)=>{

            if(o.isMesh){

                o.castShadow = true;

                o.receiveShadow = true;
            }

        });

        applyBurnedTree();

    });
}

//////////////////////////////////////////////////////
// GIFTS
//////////////////////////////////////////////////////

function generateGifts(){

    for(let i=0;i<CONFIG.gifts;i++){

        spawnGift();
    }

}

function spawnGift(){

    loader.load("./gift.glb",(gltf)=>{

        const gift = gltf.scene;

        gift.scale.set(2,2,2);

        gift.position.copy(
            randomOpenPosition(4)
        );

        gift.position.y = 1;

        scene.add(gift);

        gifts.push(gift);

    });

}

//////////////////////////////////////////////////////
// POWERS
//////////////////////////////////////////////////////

function generatePowers(){

    for(let i=0;i<CONFIG.powers;i++){

        loader.load("./power.glb",(gltf)=>{

            const power = gltf.scene;

            power.scale.set(2.5,2.5,2.5);

            power.position.copy(
                randomOpenPosition(4)
            );

            power.position.y = 1;

            scene.add(power);

            powers.push(power);

        });

    }

}

//////////////////////////////////////////////////////
// BOOTS
//////////////////////////////////////////////////////

function generateBoots(){

    for(let i=0;i<CONFIG.boots;i++){

        spawnBoot();
    }

}

function spawnBoot(){

    loader.load("./boot.glb",(gltf)=>{

        const boot = gltf.scene;

        boot.scale.set(2.4,2.4,2.4);

        boot.position.copy(
            randomOpenPosition(4)
        );

        boot.position.y = 1;

        scene.add(boot);

        boots.push(boot);

    });

}

//////////////////////////////////////////////////////
// GUARDS
//////////////////////////////////////////////////////

function loadGuardTemplate(){

    if(
        guardTemplate ||
        guardTemplateLoading
    ) return;

    guardTemplateLoading = true;

    loader.load("./guard.glb",(gltf)=>{

        guardTemplate = gltf.scene;

        guardTemplateLoading = false;

        guardTemplate.traverse((o)=>{

            if(o.isMesh){

                o.castShadow = true;

                o.receiveShadow = true;
            }

        });

    });
}

function showGuard(tank,attemptedPosition){

    if(!guardTemplate) return;

    if(!tank.userData.guard){

        tank.userData.guard =
            guardTemplate.clone(true);

        tank.userData.guard.scale.setScalar(2.2);

        scene.add(tank.userData.guard);
    }

    const guard =
        tank.userData.guard;

    const mapLimit =
        CONFIG.mapSize * 0.47;

    const guardDirection =
        attemptedPosition
        .clone()
        .sub(tank.position);

    guardDirection.y = 0;

    if(guardDirection.lengthSq() < 0.001){

        guardDirection.set(0,0,-1)
        .applyQuaternion(tank.quaternion);

    }

    guardDirection.normalize();

    const guardPosition =
        tank.position
        .clone()
        .add(
            guardDirection.multiplyScalar(8)
        );

    guard.position.set(
        THREE.MathUtils.clamp(
            guardPosition.x,
            -mapLimit,
            mapLimit
        ),
        0,
        THREE.MathUtils.clamp(
            guardPosition.z,
            -mapLimit,
            mapLimit
        )
    );

    placeOnGround(guard);

    guard.position.y += 1.8;

    guard.lookAt(
        tank.position.x,
        guard.position.y,
        tank.position.z
    );
}

function hideGuard(tank){

    if(
        !tank ||
        !tank.userData.guard
    ) return;

    scene.remove(tank.userData.guard);

    tank.userData.guard = null;
}

//////////////////////////////////////////////////////
// DINOS
//////////////////////////////////////////////////////

function generateDinos(){

    loader.load("./dino.glb",(gltf)=>{

        const template = gltf.scene;

        template.traverse((o)=>{

            if(o.isMesh){

                o.castShadow = false;

                o.receiveShadow = false;
            }

        });

        for(let i=0;i<CONFIG.dinos;i++){

            spawnDino(template);
        }

    });

}

function spawnDino(template){

    const dino =
        template.clone(true);

    const scale =
        CONFIG.dinoScale *
        (0.85 + Math.random()*0.3);

    dino.scale.setScalar(scale);

    dino.position.copy(
        randomOpenPosition(
            CONFIG.dinoSpawnClearance
        )
    );

    placeOnGround(dino);

    dino.rotation.y =
        Math.random() * Math.PI * 2 +
        CONFIG.dinoRotationOffset;

    dino.userData = {

        target:randomOpenPosition(
            CONFIG.dinoSpawnClearance
        ),

        speed:
            CONFIG.dinoSpeed *
            (0.8 + Math.random()*0.4),

        thinkTimer:
            Math.random() *
            CONFIG.dinoThinkInterval,

        colliderRadius:
            CONFIG.dinoColliderRadius *
            scale

    };

    scene.add(dino);

    dinos.push(dino);
}

function chooseDinoTarget(dino){

    dino.userData.target =
        randomOpenPosition(
            CONFIG.dinoSpawnClearance
        );

    dino.userData.thinkTimer =
        CONFIG.dinoThinkInterval *
        (0.7 + Math.random()*0.6);
}

function updateDinos(delta){

    const mapLimit =
        CONFIG.mapSize * 0.45;

    for(const dino of dinos){

        const data = dino.userData;

        data.thinkTimer -= delta * 1000;

        const targetDistance =
            dino.position.distanceTo(
                data.target
            );

        if(
            data.thinkTimer <= 0 ||
            targetDistance < 6
        ){

            chooseDinoTarget(dino);
        }

        const previousX =
            dino.position.x;

        const previousZ =
            dino.position.z;

        const dx =
            data.target.x -
            dino.position.x;

        const dz =
            data.target.z -
            dino.position.z;

        const distance =
            Math.hypot(dx,dz);

        if(distance <= 0.001){

            continue;
        }

        const dirX = dx / distance;

        const dirZ = dz / distance;

        const targetRotation =
            Math.atan2(-dirX,-dirZ) +
            CONFIG.dinoRotationOffset;

        let rotationDelta =
            targetRotation -
            dino.rotation.y;

        rotationDelta =
            Math.atan2(
                Math.sin(rotationDelta),
                Math.cos(rotationDelta)
            );

        dino.rotation.y +=
            THREE.MathUtils.clamp(
                rotationDelta,
                -CONFIG.dinoTurnSpeed,
                CONFIG.dinoTurnSpeed
            );

        dino.position.x +=
            dirX * data.speed * delta;

        dino.position.z +=
            dirZ * data.speed * delta;

        const hitObstacle =
            dino.position.x < -mapLimit ||
            dino.position.x > mapLimit ||
            dino.position.z < -mapLimit ||
            dino.position.z > mapLimit ||
            isDinoBlocked(dino);

        if(hitObstacle){

            dino.position.x = previousX;

            dino.position.z = previousZ;

            chooseDinoTarget(dino);
        }

    }

}

function isDinoBlocked(dino){

    const radius =
        dino.userData.colliderRadius;

    for(const tree of trees){

        const treeRadius =
            tree.userData.colliderRadius || 3;

        if(
            dino.position.distanceTo(
                tree.position
            ) <
            radius + treeRadius
        ){

            return true;
        }

    }

    const tanks = [
        leftTank,
        rightTank
    ];

    for(const tank of tanks){

        if(
            tank &&
            dino.position.distanceTo(
                tank.position
            ) <
            radius + 5
        ){

            return true;
        }

    }

    return false;
}

//////////////////////////////////////////////////////
// MESSAGES
//////////////////////////////////////////////////////

function notify(tank,text){

    const id = tank.userData.isLeft
        ? "messagesLeft"
        : "messagesRight";

    const box = document.getElementById(id);

    const div = document.createElement("div");

    div.className = "message";

    div.innerText = text;

    box.appendChild(div);

    setTimeout(()=>{
        div.remove();
    },4000);

}

//////////////////////////////////////////////////////
// SHOOT
//////////////////////////////////////////////////////

function shoot(tank,power,type="normal"){

    if(
        !tank ||
        gameOver
    ) return;


    if(type === "normal"){

        if(!OPTION_infiniteAmmo && tank.userData.ammo <= 0){
            notify(tank,"PLUS DE MUNITIONS");
            return;
        }

        if(!OPTION_infiniteAmmo){
            tank.userData.ammo--;
        }
    }

    updateHUD();

    const dir = new THREE.Vector3(
        0,0,-1
    );

    dir.applyQuaternion(
        tank.quaternion
    );

    const shellRadius =
        type === "ultra"
        ? 0.75
        : 0.35;

    const shell = new THREE.Mesh(

        new THREE.SphereGeometry(
            shellRadius,
            32,
            32
        ),

        new THREE.MeshStandardMaterial({

            color:
                type === "ultra"
                ? 0xffd000
                : 0x111111,

            emissive:
                type === "ultra"
                ? 0xff2200
                : 0xff6600,

            metalness:1,

            roughness:0.2

        })

    );

    shell.position.copy(
        tank.position
    );

    shell.position.add(
        dir.clone()
        .multiplyScalar(
            type === "ultra"
            ? 6
            : 3
        )
    );

    shell.position.y += 2;

    shell.castShadow = true;

    scene.add(shell);

    bullets.push({

        mesh:shell,

        owner:tank,

        type,

        traveled:0,

        velocity:new THREE.Vector3(

            dir.x*power,
            power*0.8,
            dir.z*power

        )

    });

}

function shootUltraBomb(tank){

    if(
        !tank ||
        gameOver
    ) return;

    if(!OPTION_infiniteUltra){
        if(tank.userData.bombs <= 0){
            notify(tank,"AUCUNE BOMBE ULTRA");
            return;
        }

        tank.userData.bombs--;
    }

    updateHUD();

    shoot(tank,1,"ultra");
}

//////////////////////////////////////////////////////
// BULLETS
//////////////////////////////////////////////////////

function updateBullets(){

    for(let i=bullets.length-1;i>=0;i--){

        const b = bullets[i];

        b.velocity.y -= 0.025;

        b.mesh.position.add(
            b.velocity
        );

        b.traveled +=
            Math.hypot(
                b.velocity.x,
                b.velocity.z
            );

        if(b.mesh.position.y <= 0){

            detonateBullet(
                b,
                i,
                b.mesh.position
            );

            continue;
        }

        const canHitCloseObstacle =
            b.type !== "ultra" ||
            b.traveled >=
            CONFIG.ultraBombSafeDistance;

        let hitTree = false;

        if(canHitCloseObstacle)
        for(const tree of trees){

            const radius =
                (tree.userData.colliderRadius || 3) +
                CONFIG.treeBurnImpactRadius;

            if(
                b.mesh.position.distanceTo(
                    tree.position
                ) <
                radius + 1
            ){

                if(b.type === "ultra"){

                    detonateBullet(
                        b,
                        i,
                        b.mesh.position
                    );

                }
                else{

                    explosion(
                        tree.position
                    );

                    burnTree(tree);

                    removeBullet(b,i);
                }

                hitTree = true;

                break;
            }

        }

        if(hitTree){

            continue;
        }

        let hitDino = false;

        if(canHitCloseObstacle)
        for(const dino of dinos){

            if(
                b.mesh.position.distanceTo(
                    dino.position
                ) <
                dino.userData.colliderRadius + 1
            ){

                if(b.type === "ultra"){

                    detonateBullet(
                        b,
                        i,
                        b.mesh.position
                    );

                }
                else{

                    explosion(
                        dino.position
                    );

                    killDino(dino, b.owner);

                    removeBullet(b,i);
                }

                hitDino = true;

                break;
            }

        }

        if(hitDino){

            continue;
        }

        const targets = [
            leftTank,
            rightTank
        ];

        for(const t of targets){

            if(!t) continue;

            if(t === b.owner) continue;

            if(
                b.mesh.position.distanceTo(
                    t.position
                ) < 5
            ){

                explosion(
                    t.position
                );

                removeBullet(b,i);

                win(
                    b.owner.userData.isLeft
                    ? "JOUEUR GAUCHE"
                    : "JOUEUR DROIT"
                );

                break;
            }

        }

    }

}

function removeBullet(b,index){

    scene.remove(
        b.mesh
    );

    bullets.splice(index,1);
}

function detonateBullet(b,index,pos){

    if(b.type === "ultra"){

        explosion(
            pos,
            2.8
        );

        applyUltraBombDamage(
            pos,
            b.owner
        );

    }
    else{

        explosion(pos);
    }

    removeBullet(b,index);
}

function applyUltraBombDamage(pos,owner){

    for(const tree of trees){

        if(
            pos.distanceTo(tree.position) <
            CONFIG.ultraBombRadius
        ){

            burnTree(tree);
        }

    }

    for(let i=dinos.length-1;i>=0;i--){

        const dino = dinos[i];

        if(
            pos.distanceTo(dino.position) <
            CONFIG.ultraBombRadius
        ){

            killDino(dino);
        }

    }

    const enemy =
        owner === leftTank
        ? rightTank
        : leftTank;

    if(
        enemy &&
        pos.distanceTo(enemy.position) <
        CONFIG.ultraBombRadius
    ){

        win(
            owner.userData.isLeft
            ? "JOUEUR GAUCHE"
            : "JOUEUR DROIT"
        );
    }
}

function killDino(dino, killerTank) {

    const index =
        dinos.indexOf(dino);

    if(index !== -1){

        dinos.splice(index,1);
    }

    scene.remove(dino);

    // Incrémenter le compteur du joueur qui a tué le dino
    if (killerTank) {
        if (killerTank === leftTank) dinoKillsLeft++;
        if (killerTank === rightTank) dinoKillsRight++;
        updateHUD();
    }
}

//////////////////////////////////////////////////////
// EXPLOSIONS
//////////////////////////////////////////////////////

function explosion(pos,size=1){

    const geo =
        new THREE.SphereGeometry(
            1,32,32
        );

    const mat =
        new THREE.MeshBasicMaterial({

            color:0xffaa00,

            transparent:true,

            opacity:1

        });

    const mesh =
        new THREE.Mesh(geo,mat);

    mesh.position.copy(pos);

    mesh.scale.setScalar(size);

    scene.add(mesh);

    explosions.push({

        mesh,
        life:1

    });

}

function updateExplosions(){

    for(let i=
        explosions.length-1;
        i>=0;
        i--
    ){

        const e = explosions[i];

        e.life -= 0.03;

        e.mesh.scale.multiplyScalar(
            1.08
        );

        e.mesh.material.opacity =
            e.life;

        if(e.life <= 0){

            scene.remove(
                e.mesh
            );

            explosions.splice(i,1);

        }

    }

}

//////////////////////////////////////////////////////
// MOVE
//////////////////////////////////////////////////////

function moveTank(
    tank,
    controls
){

    if(
        !tank ||
        gameOver
    ) return;

    const speed =
        CONFIG.tankBaseSpeed *
        (
            Date.now() <
            tank.userData.speedBoostUntil
            ? CONFIG.speedBoostMultiplier
            : 1
        );

    const previousPosition =
    tank.position.clone();
    const rot = 0.02;

    if(keys[controls.left]){

        tank.rotation.y += rot;
    }

    if(keys[controls.right]){

        tank.rotation.y -= rot;
    }

    const dir =
        new THREE.Vector3(
            0,0,-1
        );

    dir.applyQuaternion(
        tank.quaternion
    );

    if(keys[controls.forward]){

        tank.position.add(
            dir.clone()
            .multiplyScalar(speed)
        );

    }

    if(keys[controls.back]){

        tank.position.add(
            dir.clone()
            .multiplyScalar(-speed)
        );

    }

    const mapLimit =
        CONFIG.mapSize * 0.47;

    const outOfBounds =
        Math.abs(tank.position.x) > mapLimit ||
        Math.abs(tank.position.z) > mapLimit;

    if(outOfBounds){

        const attemptedPosition =
            tank.position.clone();

        tank.position.copy(
            previousPosition
        );

        showGuard(
            tank,
            attemptedPosition
        );

        return;
    }

    hideGuard(tank);

    handleTreeCollisions(
    tank,
    previousPosition
);

    handleDinoCollisions(
    tank,
    previousPosition
);

}
function handleTreeCollisions(tank,previousPosition){

    for(const tree of trees){

        const distance =
            tank.position.distanceTo(
                tree.position
            );

        const limit =
            tree.userData.colliderRadius + 1.5;

        if(distance < limit){

            tank.position.copy(
                previousPosition
            );

            return;
        }

    }

}

function handleDinoCollisions(tank,previousPosition){

    for(const dino of dinos){

        const distance =
            tank.position.distanceTo(
                dino.position
            );

        const limit =
            dino.userData.colliderRadius + 1.5;

        if(distance < limit){

            if(
                Date.now() >
                tank.userData.dinoPenaltyUntil
            ){

                tank.userData.ammo =
                    Math.max(
                        0,
                        tank.userData.ammo -
                        CONFIG.dinoAmmoPenalty
                    );

                tank.userData.dinoPenaltyUntil =
                    Date.now() +
                    CONFIG.dinoPenaltyCooldown;

                notify(
                    tank,
                    "-5 OBUS : DINO !"
                );

                updateHUD();
            }

            tank.position.copy(
                previousPosition
            );

            return;
        }

    }

}
//////////////////////////////////////////////////////
// PICKUPS
//////////////////////////////////////////////////////

function updatePickups(){

    const players = [
        leftTank,
        rightTank
    ];

    for(const p of players){

        if(!p) continue;

        //////////////////////////////////////////////////
        // GIFTS
        //////////////////////////////////////////////////

        for(let i=gifts.length-1;
            i>=0;
            i--
        ){

            const g = gifts[i];

            if(
                p.position.distanceTo(
                    g.position
                ) < 6
            ){

                p.userData.ammo =
                    CONFIG.maxAmmo;

                notify(
                    p,
                    "MUNITIONS RECHARGÉES"
                );

                scene.remove(g);

                gifts.splice(i,1);

                spawnGift();

            }

        }

        //////////////////////////////////////////////////
        // POWER
        //////////////////////////////////////////////////

        for(let i=powers.length-1;
            i>=0;
            i--
        ){

            const power = powers[i];

            if(
                p.position.distanceTo(
                    power.position
                ) < 6
            ){

                p.userData.bombs++;

                notify(

                    p,

                    "BOMBE ULTRA OBTENUE"

                );

                scene.remove(power);

                powers.splice(i,1);

            }

        }

        //////////////////////////////////////////////////
        // BOOTS
        //////////////////////////////////////////////////

        for(let i=boots.length-1;
            i>=0;
            i--
        ){

            const boot = boots[i];

            if(
                p.position.distanceTo(
                    boot.position
                ) < 6
            ){

                p.userData.speedBoostUntil =
                    Date.now() +
                    CONFIG.bootTime;

                notify(
                    p,
                    "BOOST VITESSE 20s"
                );

                setTimeout(()=>{

                    if(
                        Date.now() >=
                        p.userData.speedBoostUntil
                    ){

                    notify(
                        p,
                        "BOOST TERMINÉ"
                    );

                    }

                },20000);

                scene.remove(boot);

                boots.splice(i,1);

                spawnBoot();

            }

        }

    }

}

//////////////////////////////////////////////////////
// HUD
//////////////////////////////////////////////////////

function updateHUD() {
    if(leftTank){
        document.getElementById("ammoLeft").innerText =
            "MUNITIONS : " + (OPTION_infiniteAmmo ? "INF" : leftTank.userData.ammo);
        document.getElementById("powerLeft").innerText =
            "BOMBES ULTRA : " + (OPTION_infiniteUltra ? "INF" : leftTank.userData.bombs);
        document.getElementById("dinoKillsLeft").innerText =
            "DINOS TUÉS : " + dinoKillsLeft;
    }
    if(rightTank){
        document.getElementById("ammoRight").innerText =
            "MUNITIONS : " + (OPTION_infiniteAmmo ? "INF" : rightTank.userData.ammo);
        document.getElementById("powerRight").innerText =
            "BOMBES ULTRA : " + (OPTION_infiniteUltra ? "INF" : rightTank.userData.bombs);
        document.getElementById("dinoKillsRight").innerText =
            "DINOS TUÉS : " + dinoKillsRight;
    }
}

//////////////////////////////////////////////////////
// RADAR
//////////////////////////////////////////////////////

function drawRadar(canvas,tank){

    if(!tank) return;

    const ctx =
        canvas.getContext("2d");
    ctx.save();

ctx.beginPath();

ctx.arc(
    100,
    100,
    100,
    0,
    Math.PI * 2
);

ctx.clip();
    ctx.clearRect(
        0,0,200,200
    );

    ctx.fillStyle = "#111";

    ctx.fillRect(
        0,0,200,200
    );

    function dot(obj,color){

        const dx =
            obj.position.x -
            tank.position.x;

        const dz =
            obj.position.z -
            tank.position.z;

        const scale = 0.5;

        ctx.fillStyle = color;

        ctx.beginPath();

        ctx.arc(

            100 + dx*scale,

            100 + dz*scale,

            4,

            0,

            Math.PI*2

        );

        ctx.fill();

    }

    const enemy =
        tank === leftTank
        ? rightTank
        : leftTank;

    if(enemy){

        dot(enemy,"red");
    }

    dinos.forEach(d=>{
        dot(d,"#c084fc");
    });

    gifts.forEach(g=>{
        dot(g,"green");
    });

    powers.forEach(p=>{
        dot(p,"yellow");
    });

    boots.forEach(b=>{
        dot(b,"#38bdf8");
    });

    drawPlayerDirection(
        ctx,
        tank
    );
ctx.restore();
}

function drawPlayerDirection(ctx,tank){

    const dirX =
        -Math.sin(tank.rotation.y);

    const dirZ =
        -Math.cos(tank.rotation.y);

    const tipX =
        100 + dirX * 14;

    const tipY =
        100 + dirZ * 14;

    const backX =
        100 - dirX * 8;

    const backY =
        100 - dirZ * 8;

    const sideX =
        -dirZ * 7;

    const sideY =
        dirX * 7;

    ctx.fillStyle = "#2563eb";

    ctx.strokeStyle = "white";

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.moveTo(tipX,tipY);

    ctx.lineTo(
        backX + sideX,
        backY + sideY
    );

    ctx.lineTo(
        backX - sideX,
        backY - sideY
    );

    ctx.closePath();

    ctx.fill();

    ctx.stroke();
}

//////////////////////////////////////////////////////
// CAMERAS
//////////////////////////////////////////////////////

function updateCameras(){

    if(leftTank){

        const behind =
            new THREE.Vector3(
                0,7,14
            );

        behind.applyQuaternion(
            leftTank.quaternion
        );

        cameraLeft.position.copy(

            leftTank.position
            .clone()
            .add(behind)

        );

        cameraLeft.lookAt(
            leftTank.position
        );

    }

    if(rightTank){

        const behind =
            new THREE.Vector3(
                0,7,14
            );

        behind.applyQuaternion(
            rightTank.quaternion
        );

        cameraRight.position.copy(

            rightTank.position
            .clone()
            .add(behind)

        );

        cameraRight.lookAt(
            rightTank.position
        );

    }

}

//////////////////////////////////////////////////////
// WIN
//////////////////////////////////////////////////////

function win(text){

    // In Free Mode we don't end the game; just notify
    if(OPTION_freeMode){
        const msg = text + " TOUCHE ! (Free Mode)";
        // show as message on both sides
        if(leftTank) notify(leftTank,msg);
        if(rightTank) notify(rightTank,msg);
        return;
    }

    if(gameOver) return;

    gameOver = true;

    hideGuard(leftTank);

    hideGuard(rightTank);

    const w =
        document.getElementById(
            "winner"
        );

    document
    .getElementById("winnerText")
    .innerText =
        text + " REMPORTE JURASSIC TANK CLASH";

    w.style.display = "block";

}

//////////////////////////////////////////////////////
// RENDER
//////////////////////////////////////////////////////

function render(){

    const w = window.innerWidth;

    const h = window.innerHeight;

    if(OPTION_soloMode){

        // full screen left camera
        renderer.setViewport(0,0,w,h);
        renderer.setScissor(0,0,w,h);
        renderer.render(scene,cameraLeft);

        drawRadar(document.getElementById("radarLeft"), leftTank);
        return;
    }

    renderer.setViewport(
        0,0,w/2,h
    );

    renderer.setScissor(
        0,0,w/2,h
    );

    renderer.render(
        scene,
        cameraLeft
    );

    renderer.setViewport(
        w/2,0,w/2,h
    );

    renderer.setScissor(
        w/2,0,w/2,h
    );

    renderer.render(
        scene,
        cameraRight
    );

}

//////////////////////////////////////////////////////
// LOOP
//////////////////////////////////////////////////////

function animate(){

    requestAnimationFrame(
        animate
    );

    if(!gameStarted) return;

    if(gameOver){

        render();

        return;
    }

    const delta =
        Math.min(
            clock.getDelta(),
            0.05
        );

    if(OPTION_soloMode){

        // Single player uses arrow keys by default (config demandé)
        moveTank(leftTank,{
            forward:"arrowup",
            left:"arrowleft",
            right:"arrowright",
            back:"arrowdown"
        });

    } else {

        moveTank(leftTank,{
            forward:"z",
            left:"q",
            right:"s",
            back:"w"
        });

        moveTank(rightTank,{
            forward:"arrowup",
            left:"arrowleft",
            right:"arrowright",
            back:"arrowdown"
        });

    }

    updateBullets();

    updateExplosions();

    updateDinos(delta);

    updatePickups();

    updateHUD();

    updateCameras();

    // Radar: in solo mode only left radar is relevant
    drawRadar(document.getElementById("radarLeft"), leftTank);
    if(!OPTION_soloMode){
        drawRadar(document.getElementById("radarRight"), rightTank);
    }

    render();

}

animate();

window.addEventListener(
    "resize",
    ()=>{

        renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );
        if (OPTION_soloMode) {
            cameraLeft.aspect = window.innerWidth / window.innerHeight;
            cameraLeft.updateProjectionMatrix();
        } else {
            cameraLeft.aspect = (window.innerWidth / 2) / window.innerHeight;
            cameraLeft.updateProjectionMatrix();
            cameraRight.aspect = (window.innerWidth / 2) / window.innerHeight;
            cameraRight.updateProjectionMatrix();
        }
    }
);

document.addEventListener("DOMContentLoaded", function() {
    // Sélection des modes
    const modeClassic = document.getElementById("modeClassic");
    const modeFree = document.getElementById("modeFree");
    const modeSurvival = document.getElementById("modeSurvival");
    const modeDescription = document.getElementById("modeDescription");
    const selectionOptions = document.getElementById("selectionOptions");
    const advancedOptions = document.getElementById("advancedOptions");
    const selectionContainer = document.getElementById("selectionContainer");
    const startBtn = document.getElementById("startGame");

    let currentMode = "classic";

    function selectMode(mode) {
        modeClassic.classList.remove("selected");
        modeFree.classList.remove("selected");
        modeSurvival.classList.remove("selected");
        if (mode === "classic") {
            currentMode = "classic";
            modeClassic.classList.add("selected");
            modeDescription.textContent = "Mode classique : duel à 2 joueurs, aucune option spéciale.";
            selectionOptions.style.display = "none";
            advancedOptions.style.display = "none";
            selectionContainer.style.display = "flex";
        } else if (mode === "free") {
            currentMode = "free";
            modeFree.classList.add("selected");
            modeDescription.textContent = "Free Mode : options avancées, solo ou 2 joueurs, munitions et bombes infinies possibles.";
            selectionOptions.style.display = "flex";
            advancedOptions.style.display = "flex";
            selectionContainer.style.display = "flex";
        } else if (mode === "survival") {
            currentMode = "survival";
            modeSurvival.classList.add("selected");
            modeDescription.textContent = "Survival : solo uniquement, évitez les gros dinos et atteignez la fusée pour gagner !";
            selectionOptions.style.display = "none";
            advancedOptions.style.display = "none";
            selectionContainer.style.display = "none";
        }
    }
    modeClassic.addEventListener("click", () => selectMode("classic"));
    modeFree.addEventListener("click", () => selectMode("free"));
    modeSurvival.addEventListener("click", () => selectMode("survival"));
    // Sélection par défaut : Classic
    selectMode("classic");

    // Correction du lancement selon le mode
    startBtn.onclick = function() {
        if(currentMode === "classic") {
            // Classic : 2 joueurs, normal
            document.getElementById("freeMode").checked = false;
            document.getElementById("playersMode").value = "2";
            document.getElementById("infiniteAmmo").checked = false;
            document.getElementById("infiniteUltra").checked = false;
            // Lancer la partie normalement
            const leftChoice = document.getElementById("tankLeft").value;
            const rightChoice = document.getElementById("tankRight").value;
            startGame(leftChoice, rightChoice);
        } else if(currentMode === "free") {
            // Free Mode : options UI
            const leftChoice = document.getElementById("tankLeft").value;
            const rightChoice = document.getElementById("tankRight").value;
            startGame(leftChoice, rightChoice);
        } else if(currentMode === "survival") {
            // Survival : solo, logique spéciale
            startSurvivalMode();
        }
    };
});

// Implémentation du mode Survival
function startSurvivalMode() {
    // Masquer l'écran de sélection
    document.getElementById("selectionScreen").style.display = "none";
    document.body.classList.add('solo-mode');
    // Réinitialiser la scène
    while(scene.children.length > 0){ scene.remove(scene.children[0]); }
    // Recréer le sol et la lumière
    scene.add(new THREE.AmbientLight(0xffffff,2.4));
    const skyLight = new THREE.HemisphereLight(0xdff5ff,0xb6d18a,1.6);
    scene.add(skyLight);
    const sun = new THREE.DirectionalLight(0xffffff,3.2);
    sun.position.set(100,200,100);
    sun.castShadow = true;
    scene.add(sun);
    const fillLight = new THREE.DirectionalLight(0xffffff,1.2);
    fillLight.position.set(-120,80,-80);
    scene.add(fillLight);
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CONFIG.mapSize, CONFIG.mapSize),
        new THREE.MeshStandardMaterial({ color:0x547d45 })
    );
    ground.rotation.x = -Math.PI/2;
    ground.receiveShadow = true;
    scene.add(ground);
    // Charger le tank du joueur à une extrémité
    loader.load('char1.glb', function(gltf) {
        leftTank = gltf.scene;
        leftTank.position.set(-CONFIG.mapSize/2+20, 0, 0);
        leftTank.rotation.y = 0;
        leftTank.userData = {ammo: CONFIG.maxAmmo, bombs: 0, isLeft: true};
        leftTank.scale.set(CONFIG.tankScale, CONFIG.tankScale, CONFIG.tankScale);
        leftTank.castShadow = true;
        scene.add(leftTank);
        // Charger la fusée à l'autre extrémité
        loader.load('rocket.glb', function(rocketGltf) {
            const rocket = rocketGltf.scene;
            rocket.position.set(CONFIG.mapSize/2-20, 0, 0);
            rocket.scale.set(2.5,2.5,2.5);
            rocket.name = 'rocket';
            scene.add(rocket);
            // Afficher le message objectif
            showSurvivalMessage("Atteignez la fusée pour gagner !", 3500);
            // Générer les gros dinos
            spawnBigDinos();
            // Démarrer la boucle de jeu Survival
            startSurvivalLoop(leftTank, rocket);
        });
    });
}

function showSurvivalMessage(msg, duration) {
    let div = document.createElement('div');
    div.textContent = msg;
    div.style.position = 'fixed';
    div.style.top = '50%';
    div.style.left = '50%';
    div.style.transform = 'translate(-50%,-50%)';
    div.style.background = 'rgba(0,0,0,0.85)';
    div.style.color = '#fde68a';
    div.style.fontSize = '2.2rem';
    div.style.fontWeight = 'bold';
    div.style.padding = '32px 48px';
    div.style.borderRadius = '18px';
    div.style.zIndex = 2000;
    document.body.appendChild(div);
    setTimeout(()=>{ div.remove(); }, duration||3000);
}

let bigDinos = [];
let survivalActive = false;
function spawnBigDinos() {
    bigDinos = [];
    const positions = [
        [0, 0],
        [-40, 30],
        [40, -30],
        [0, 40],
        [0, -40]
    ];
    positions.forEach(([x,z]) => {
        loader.load('dinobig.glb', function(gltf) {
            const dino = gltf.scene;
            dino.position.set(x, 0, z);
            dino.userData = {mode: 'idle', speed: 0.12, target: null, isBig: true};
            dino.scale.set(3.5,3.5,3.5);
            dino.castShadow = true;
            scene.add(dino);
            bigDinos.push(dino);
        });
    });
}

function startSurvivalLoop(tank, rocket) {
    survivalActive = true;
    function loop() {
        if(!survivalActive) return;
        // Déplacement du tank (flèches)
        moveTank(tank, {
            forward: "arrowup",
            left: "arrowleft",
            right: "arrowright",
            back: "arrowdown"
        });
        // Déplacement des gros dinos
        bigDinos.forEach(dino => {
            if(!dino.userData.mode || dino.userData.mode === 'idle') {
                // Mouvement tranquille
                if(!dino.userData.wanderTarget || Math.random()<0.01) {
                    const angle = Math.random()*2*Math.PI;
                    const dist = 20+Math.random()*30;
                    dino.userData.wanderTarget = [
                        dino.position.x + Math.cos(angle)*dist,
                        dino.position.z + Math.sin(angle)*dist
                    ];
                }
                const [tx, tz] = dino.userData.wanderTarget;
                const dx = tx - dino.position.x;
                const dz = tz - dino.position.z;
                const dist = Math.sqrt(dx*dx+dz*dz);
                if(dist>2) {
                    dino.position.x += (dx/dist)*dino.userData.speed;
                    dino.position.z += (dz/dist)*dino.userData.speed;
                }
                // Détection du joueur
                const px = tank.position.x, pz = tank.position.z;
                const dpx = px - dino.position.x, dpz = pz - dino.position.z;
                const pdist = Math.sqrt(dpx*dpx+dpz*dpz);
                if(pdist < 22) {
                    // Transformation en dinoattack
                    loader.load('dinoattack.glb', function(gltf) {
                        scene.remove(dino);
                        const attackDino = gltf.scene;
                        attackDino.position.copy(dino.position);
                        attackDino.userData = {mode: 'attack', speed: 0.32, target: tank, isBig: true};
                        attackDino.scale.set(3.5,3.5,3.5);
                        attackDino.castShadow = true;
                        scene.add(attackDino);
                        bigDinos[bigDinos.indexOf(dino)] = attackDino;
                    });
                }
            } else if(dino.userData.mode === 'attack') {
                // Poursuite du joueur
                const target = dino.userData.target;
                if(target) {
                    const dx = target.position.x - dino.position.x;
                    const dz = target.position.z - dino.position.z;
                    const dist = Math.sqrt(dx*dx+dz*dz);
                    if(dist > 30) {
                        // Le joueur s'est échappé, retour idle
                        loader.load('dinobig.glb', function(gltf) {
                            scene.remove(dino);
                            const idleDino = gltf.scene;
                            idleDino.position.copy(dino.position);
                            idleDino.userData = {mode: 'idle', speed: 0.12, target: null, isBig: true};
                            idleDino.scale.set(3.5,3.5,3.5);
                            idleDino.castShadow = true;
                            scene.add(idleDino);
                            bigDinos[bigDinos.indexOf(dino)] = idleDino;
                        });
                    } else {
                        dino.position.x += (dx/dist)*dino.userData.speed*1.7;
                        dino.position.z += (dz/dist)*dino.userData.speed*1.7;
                        // Collision avec le joueur
                        if(dist < 5) {
                            survivalActive = false;
                            showSurvivalMessage("Attrapé par un dino ! Perdu.", 3000);
                            setTimeout(()=>{ window.location.reload(); }, 2500);
                        }
                    }
                }
            }
        });
        // Victoire si le joueur atteint la fusée
        const rx = rocket.position.x, rz = rocket.position.z;
        const dx = tank.position.x - rx, dz = tank.position.z - rz;
        if(Math.sqrt(dx*dx+dz*dz) < 8) {
            survivalActive = false;
            showSurvivalMessage("Bravo ! Vous avez atteint la fusée !", 3000);
            animateRocketTakeoff(rocket);
            setTimeout(()=>{ window.location.reload(); }, 3500);
            return;
        }
        // Rendu
        updateCameras();
        renderer.setViewport(0,0,window.innerWidth,window.innerHeight);
        renderer.setScissor(0,0,window.innerWidth,window.innerHeight);
        renderer.render(scene, cameraLeft);
        requestAnimationFrame(loop);
    }
    loop();
}

function animateRocketTakeoff(rocket) {
    let t = 0;
    function anim() {
        t += 1;
        rocket.position.y += 0.7;
        rocket.rotation.z += 0.04;
        if(t<60) requestAnimationFrame(anim);
    }
    anim();
}
