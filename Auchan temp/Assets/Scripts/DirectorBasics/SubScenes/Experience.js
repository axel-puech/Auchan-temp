//@input SceneObject parent

//@input Asset.Material[] quizzMaterials

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"TIME SETTINGS "}
//@input float animDuration = 0.5
//@input float rotationAmount = 0.1
//@input float betweenRoundDelay = 1
//@input float resetDelay = 1
//@input float reactivateTrackingDelay = 1
//@input float endOfQuizzDelay = 1
//@input float beforeStart = 1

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
//@ui {"widget":"label", "label":"QUESTIONS "}
//@input Asset.Texture[] question
//@ui {"widget":"separator"}
//@input Asset.Texture[] answerLeftTexture
//@ui {"widget":"separator"}
//@input Asset.Texture[] answerRightTexture

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"SOUNDS "}
//@input Component.AudioComponent answerSelect
//@input Component.AudioComponent questionPop

//@ui {"widget":"separator"}
//@input SceneObject tiltHint

//_________________________Director Setup_________________________//
script.subScene = new global.SubScene(script, script.parent);
script.subScene.OnStart = Start;
script.subScene.OnLateStart = OnLateStart;
script.subScene.OnStop = Stop;
script.subScene.SetUpdate(Update);
//__________________________Variables_____________________________//

var headPanelLeft = null;
var headPanelRight = null;
const numberRound = script.question.length;
print("number round: " + numberRound);
let currentRound = 0;

const questionMaterial = script.quizzMaterials[0];

// to calculate rotation
const baseRotationQuat = quat.fromEulerVec(new vec3(0, 0, 0));
const targetRotationQuat_Left = quat.fromEulerVec(new vec3(0, 0, Math.PI * script.rotationAmount));
const targetRotationQuat_Right = quat.fromEulerVec(new vec3(0, 0, -Math.PI * script.rotationAmount));

//________Caller________//
const activateTrackingCaller = script.subScene.CreateCaller("activateTrackingEvent", 0);
const nextQuestionCaller = script.subScene.CreateCaller("nextQuestionEvent", 0);
const endOfQuizzCaller = script.subScene.CreateCaller("endOfQuizzEvent", 0);

//________Listener________//
const headMoveListener = script.subScene.CreateListener("headMoveEvent", OnHeadMove);
//________DelayEvent________//

const beforeStartDelay = script.subScene.CreateEvent("DelayedCallbackEvent", function () {
  activateTrackingCaller.Call(1);
  fadeTiltHint.GoTo(0);
});

//____FadeImageDelay____//
const FadeInEvent = script.subScene.CreateEvent("DelayedCallbackEvent", function () {
  fadeQuizzAnim.GoTo(0);

  if (currentRound >= numberRound) {
    print("End of the quizz");
    EndOfQuizzEvent.event.reset(script.endOfQuizzDelay);
    return;
  }
  FadeOutEvent.event.reset(script.resetDelay);
});

const FadeOutEvent = script.subScene.CreateEvent("DelayedCallbackEvent", function () {
  questionMaterial.mainPass.baseTex = script.question[currentRound];
  fadeQuizzAnim.GoTo(1);
  script.questionPop.play(1);
  nextQuestionCaller.Call();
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
  questionMaterial.mainPass.baseTex = script.question[currentRound];
  fadeQuizzAnim.GoTo(1);
  headPanelRight.anims.fade.GoTo(1);
  headPanelLeft.anims.fade.GoTo(1);
  beforeStartDelay.event.reset(script.beforeStart);
  fadeTiltHint.GoTo(1);
}

function Update() {}
function Stop() {
  fadeQuizzAnim.Reset();
  fadeTiltHint.Reset();
  currentRound = 0;

  if (headPanelRight) {
    headPanelRight.resetAnimations();
    headPanelRight.resetPanelTexture();
    headPanelRight._selected = false;
  }

  if (headPanelLeft) {
    headPanelLeft.resetAnimations();
    headPanelLeft.resetPanelTexture();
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
  headPanelLeft.selected();
  headPanelRight.notSelected();
  FadeInEvent.event.reset(script.betweenRoundDelay);
}

function onRightChoice() {
  headPanelRight.selected();
  headPanelLeft.notSelected();
  FadeInEvent.event.reset(script.betweenRoundDelay);
}

//___________________________Animations_________________________//

const fadeQuizzAnim = new Animation(script.getSceneObject(), 0.5, (ratio) => {
  script.quizzMaterials.forEach((material) => {
    material.mainPass.alphaRatio = ratio;
  });
});

const fadeTiltHint = new Animation(script.getSceneObject(), 0.5, (ratio) => {
  script.tiltHint.getComponent("Component.Image").mainPass.alphaRatio = ratio;
});

//__________________________Classes_____________________________//

class HeadPanel {
  constructor(parentObject, imageObject, flareObject, isLeft, targetRotation, answerTexture, particleEmitter) {
    this._parentObject = parentObject;
    this._imageObject = imageObject;
    this._flareObject = flareObject;
    this._particleEmitter = particleEmitter;

    this._isLeft = isLeft;
    this._targetRotation = targetRotation;
    this._answerTexture = answerTexture;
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
    this._image.mainPass.baseTex = this._answerTexture[currentRound];
    this.anims.fade.GoTo(1);
  }

  resetPanelTexture() {
    this._image.mainPass.baseTex = this._answerTexture[0];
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
    script.answerLeftTexture,
    script.particlesLeft,
  );

  headPanelRight = new HeadPanel(
    script.parentRight,
    script.answerRight,
    script.flareRight,
    false,
    targetRotationQuat_Right,
    script.answerRightTexture,
    script.particlesRight,
  );
}
