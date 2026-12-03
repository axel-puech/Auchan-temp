//@input SceneObject parent

//@input Asset.Material[] outroMaterials
//@input SceneObject endText
//@input vec2 offsetEndText
//@input float idleDuration = 0.5

//@input Component.AudioComponent finalReveal

//_________________________Director Setup_________________________//
script.subScene = new global.SubScene(script, script.parent);
script.subScene.OnStart = Start;
script.subScene.OnLateStart = OnLateStart;
script.subScene.OnStop = Stop;
script.subScene.SetUpdate(Update);
//__________________________Variables_____________________________//
//________Caller________//
//________Listener________//
//________DelayEvent________//

//_________________________Director_Functions_____________________//
function Start() {}
function OnLateStart() {
  fadeAnim.GoTo(1);
  translateEndText.Start(-1);
  script.finalReveal.play(1);
}
function Update() {}
function Stop() {
  fadeAnim.Reset();
  translateEndText.Reset();
}
//___________________________Functions__________________________//

//___________________________Animations_________________________//

const fadeAnim = new Animation(script.getSceneObject(), 1, (ratio) => {
  script.outroMaterials.forEach((material) => {
    material.mainPass.alphaRatio = ratio;
  });
});

//___________________________Idle_________________________//

const endTextTransform = script.endText.getComponent("Component.ScreenTransform");
const baseCenterEndText = endTextTransform.anchors.getCenter();
const targetCenterEndText = new vec2(
  baseCenterEndText.x + script.offsetEndText.x,
  baseCenterEndText.y + script.offsetEndText.y,
);

const translateEndText = new Animation(
  script.getSceneObject(),
  script.idleDuration,
  (ratio) => {
    const animationProgress = 1 - ratio;
    const currentCenter = vec2.lerp(baseCenterEndText, targetCenterEndText, animationProgress);
    endTextTransform.anchors.setCenter(currentCenter);
  },
  RepeatMode.PingPong,
);
translateEndText.Easing = QuadraticInOut;
