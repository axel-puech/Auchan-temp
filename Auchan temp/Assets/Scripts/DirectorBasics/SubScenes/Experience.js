//@input SceneObject parent

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"TIME SETTINGS "}
//@input float animDuration = 0.5
//@input float rotationAmount = 0.1
//@input float betweenRoundDelay = 1
//@input float resetDelay = 1
//@input float reactivateTrackingDelay = 1
//@input float endOfQuizzDelay = 1
// delay before the head tracking starts (intro visible, nothing happens)
//@input float beforeStart = 2

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"ANIMATION SETTINGS "}
//@input float scaleUpAmount = 0.3
//@input float scaleDownAmount = 0.2

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"LEFT HEAD PANEL "}
//@input SceneObject parentLeft
//@input SceneObject answerLeft
//@input SceneObject flareLeft
//@input Component.VFXComponent particlesLeft

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"RIGHT HEAD PANEL "}
//@input SceneObject parentRight
//@input SceneObject answerRight
//@input SceneObject flareRight
//@input Component.VFXComponent particlesRight

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"INTRO "}
// "Penche la tête", "Sur quel produit ?" and the tilt head hint : hidden at the first head tilt
//@input Asset.Material[] introMaterials
//@input float introFadeDuration = 0.5

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"QUIZZ "}
// all the product textures : the pairs are drawn at random from this list
//@input Asset.Texture[] quizzTextures
//@input int roundCount = 4 {"widget":"slider", "min":1, "max":8, "step":1}

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"SOUNDS "}
//@input Component.AudioComponent answerSelect

//_________________________Director Setup_________________________//
script.subScene = new global.SubScene(script, script.parent);
script.subScene.OnStart = Start;
script.subScene.OnLateStart = OnLateStart;
script.subScene.OnStop = Stop;
script.subScene.SetUpdate(Update);
//__________________________Variables_____________________________//

var headPanelLeft = null;
var headPanelRight = null;
// number of rounds of the current game, set in drawPairs()
let numberRound = 0;
let currentRound = 0;
// pairs drawn at the start of each game : [[leftTexture, rightTexture], ...]
let pairs = [];
// true while "Penche la tête", "Sur quel produit ?" and the tilt hint are shown
let introVisible = false;

// to calculate rotation
const baseRotationQuat = quat.fromEulerVec(new vec3(0, 0, 0));
const targetRotationQuat_Left = quat.fromEulerVec(new vec3(0, 0, Math.PI * script.rotationAmount));
const targetRotationQuat_Right = quat.fromEulerVec(new vec3(0, 0, -Math.PI * script.rotationAmount));

//________Caller________//
const activateTrackingCaller = script.subScene.CreateCaller("activateTrackingEvent", 0);
const nextRoundCaller = script.subScene.CreateCaller("nextRoundEvent", 0);
const endOfQuizzCaller = script.subScene.CreateCaller("endOfQuizzEvent", 0);
// sends the number of rounds at the start of the game
const quizzStartCaller = script.subScene.CreateCaller("quizzStartEvent", 0);
// sends the points won by an answer (always 1 : every answer is a good one)
const answerCaller = script.subScene.CreateCaller("answerEvent", 0);

//________Listener________//
const headMoveListener = script.subScene.CreateListener("headMoveEvent", OnHeadMove);
//________DelayEvent________//

const beforeStartDelay = script.subScene.CreateEvent("DelayedCallbackEvent", function () {
  activateTrackingCaller.Call(1);
});

//____RoundDelay____//
const EndOfRoundEvent = script.subScene.CreateEvent("DelayedCallbackEvent", function () {
  if (currentRound >= numberRound) {
    print("End of the quizz");
    EndOfQuizzEvent.event.reset(script.endOfQuizzDelay);
    return;
  }
  NextRoundEvent.event.reset(script.resetDelay);
});

const NextRoundEvent = script.subScene.CreateEvent("DelayedCallbackEvent", function () {
  nextRoundCaller.Call();
  ReactivateTrackingEvent.event.reset(script.reactivateTrackingDelay);
});

const ReactivateTrackingEvent = script.subScene.CreateEvent("DelayedCallbackEvent", function () {
  activateTrackingCaller.Call(1);
});

const EndOfQuizzEvent = script.subScene.CreateEvent("DelayedCallbackEvent", function () {
  endOfQuizzCaller.Call();
  script.subScene.CallEnd(null);
});

//_________________________Director_Functions_____________________//
function Start() {}

function OnLateStart() {
  Instantiation();
  drawPairs();
  quizzStartCaller.Call(numberRound);

  // first pair already above the head
  headPanelLeft.applyRoundTexture();
  headPanelRight.applyRoundTexture();
  headPanelRight.anims.fade.GoTo(1);
  headPanelLeft.anims.fade.GoTo(1);

  // intro texts + tilt hint
  introVisible = true;
  fadeIntroAnim.GoTo(1);

  // nothing happens until the head tracking starts
  beforeStartDelay.event.reset(script.beforeStart);
}

function Update() {}
function Stop() {
  currentRound = 0;
  pairs = [];
  introVisible = false;
  fadeIntroAnim.Reset();

  if (headPanelRight) {
    headPanelRight.resetAnimations();
    headPanelRight._selected = false;
  }

  if (headPanelLeft) {
    headPanelLeft.resetAnimations();
    headPanelLeft._selected = false;
  }
}
//___________________________Functions__________________________//

function OnHeadMove(value) {
  switch (value) {
    case 0:
      break;
    case 1:
      currentRound++;
      print("Head moved left");
      onLeftChoice();
      activateTrackingCaller.Call(0);
      script.answerSelect.play(1);
      break;
    case 2:
      currentRound++;
      print("Head moved right");
      onRightChoice();
      activateTrackingCaller.Call(0);
      script.answerSelect.play(1);

      break;
  }
}

function onLeftChoice() {
  onAnswer();
  headPanelLeft.selected();
  headPanelRight.notSelected();
  EndOfRoundEvent.event.reset(script.betweenRoundDelay);
}

function onRightChoice() {
  onAnswer();
  headPanelRight.selected();
  headPanelLeft.notSelected();
  EndOfRoundEvent.event.reset(script.betweenRoundDelay);
}

function onAnswer() {
  // the first answer also hides the intro
  hideIntro();
  answerCaller.Call(1);
}

function hideIntro() {
  if (!introVisible) return;
  introVisible = false;
  fadeIntroAnim.GoTo(0);
}

// draws numberRound random pairs from quizzTextures, a texture is never used twice
function drawPairs() {
  const textureCount = script.quizzTextures.length;
  const maxRound = Math.floor(textureCount / 2);
  numberRound = Math.min(Math.max(script.roundCount, 1), maxRound);
  if (numberRound < script.roundCount) {
    print("WARNING: only " + textureCount + " quizz textures, number of rounds limited to " + numberRound);
  }

  // shuffle a copy of the textures (Fisher-Yates)
  const shuffled = [];
  for (let i = 0; i < textureCount; i++) {
    shuffled.push(script.quizzTextures[i]);
  }
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  // take them two by two
  pairs = [];
  for (let round = 0; round < numberRound; round++) {
    pairs.push([shuffled[round * 2], shuffled[round * 2 + 1]]);
  }
  print("number round: " + numberRound);
}

function getPairTexture(isLeft, round) {
  const pair = pairs[round];
  if (!pair) return null;
  return isLeft ? pair[0] : pair[1];
}

//___________________________Animations_________________________//

const fadeIntroAnim = new Animation(script.getSceneObject(), script.introFadeDuration, (ratio) => {
  script.introMaterials.forEach((material) => {
    material.mainPass.alphaRatio = ratio;
  });
});

//__________________________Classes_____________________________//

class HeadPanel {
  constructor(parentObject, imageObject, flareObject, isLeft, targetRotation, particleEmitter) {
    this._parentObject = parentObject;
    this._imageObject = imageObject;
    this._flareObject = flareObject;
    this._particleEmitter = particleEmitter;

    this._isLeft = isLeft;
    this._targetRotation = targetRotation;
    this._selected = false;

    this._resetDelay = script.subScene.CreateEvent("DelayedCallbackEvent", this.resetPanel.bind(this));
    this._nextDelay = script.subScene.CreateEvent("DelayedCallbackEvent", this.nextPanel.bind(this));

    // Parent object
    this._parentTransform = this._parentObject.getTransform();

    // Image object
    this._image = this._imageObject.getComponent("Component.Image");

    // Flare object
    this._flareImage = this._flareObject.getComponent("Component.Image");

    this.anims = {
      fade: null,
      scale_up: null,
      scale_down: null,
      fade_flare: null,
      transparent: null,
      rotation: null,
      fade_particles: null,
    };
    this.initAnimations();
    this.resetAnimations();
  }

  resetPanel() {
    if (currentRound >= numberRound) {
      print("End of the quizz");
    } else {
      this._nextDelay.event.reset(script.resetDelay);
    }
    if (this._selected) {
      this.anims.rotation.GoTo(0);
      this.anims.scale_up.GoTo(0);
      this.anims.fade.GoTo(0);
      this.anims.fade_flare.GoTo(0);
      this.anims.fade_particles.GoTo(0);
      this._selected = false;
    } else {
      this.anims.fade.GoTo(0);
      this.anims.scale_down.GoTo(0);
    }
  }

  nextPanel() {
    this.applyRoundTexture();
    this.anims.fade.GoTo(1);
  }

  applyRoundTexture() {
    const texture = getPairTexture(this._isLeft, currentRound);
    if (texture) {
      this._image.mainPass.baseTex = texture;
    }
  }

  selected() {
    this._selected = true;
    this.anims.rotation.GoTo(1);
    this.anims.scale_up.GoTo(1);
    this.anims.fade_flare.GoTo(1);
    this._resetDelay.event.reset(script.betweenRoundDelay);
    this.anims.fade_particles.GoTo(1);
  }

  notSelected() {
    this.anims.scale_down.GoTo(1);
    this.anims.fade.GoTo(0.5);
    this._resetDelay.event.reset(script.betweenRoundDelay);
  }

  initAnimations() {
    // Fade animation
    this.anims.fade = new Animation(script.getSceneObject(), script.animDuration, (ratio) => {
      this._image.mainPass.alphaRatio = ratio;
    });

    // Scale up animation
    this.anims.scale_up = new Animation(script.getSceneObject(), script.animDuration, (ratio) => {
      var scale = 1 + ratio * script.scaleUpAmount;
      this._parentTransform.setLocalScale(new vec3(scale, scale, scale));
    });
    this.anims.scale_up.Easing = QuadraticInOut;

    // Scale down animation
    this.anims.scale_down = new Animation(script.getSceneObject(), script.animDuration, (ratio) => {
      var scale = 1 - ratio * script.scaleDownAmount;
      this._parentTransform.setLocalScale(new vec3(scale, scale, scale));
    });
    this.anims.scale_down.Easing = QuadraticInOut;
    // Fade flare animation
    this.anims.fade_flare = new Animation(script.getSceneObject(), script.animDuration, (ratio) => {
      this._flareImage.mainPass.alphaRatio = ratio;
    });

    this.anims.fade_particles = new Animation(script.getSceneObject(), script.animDuration, (ratio) => {
      this._particleEmitter.asset.properties["alphaRatio"] = ratio;
    });

    // make the not selected panel a bit transparent
    this.anims.transparent = new Animation(script.getSceneObject(), script.animDuration, (ratio) => {
      this._image.mainPass.alphaRatio = 1 - ratio * 0.5;
    });

    // Rotation animation
    this.anims.rotation = new Animation(script.getSceneObject(), script.animDuration, (ratio) => {
      var rotationQuat = quat.slerp(baseRotationQuat, this._targetRotation, ratio);
      this._parentTransform.setLocalRotation(rotationQuat);
    });
  }

  resetAnimations() {
    this.anims.fade.Reset();
    this.anims.scale_up.Reset();
    this.anims.scale_down.Reset();
    this.anims.fade_flare.Reset();
    this.anims.transparent.Reset();
    this.anims.rotation.Reset();
    this.anims.fade_particles.Reset();
  }
}

function Instantiation() {
  headPanelLeft = new HeadPanel(
    script.parentLeft,
    script.answerLeft,
    script.flareLeft,
    true,
    targetRotationQuat_Left,
    script.particlesLeft,
  );

  headPanelRight = new HeadPanel(
    script.parentRight,
    script.answerRight,
    script.flareRight,
    false,
    targetRotationQuat_Right,
    script.particlesRight,
  );
}
