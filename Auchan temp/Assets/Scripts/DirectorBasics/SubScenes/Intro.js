//@input SceneObject parent

//@input SceneObject introButton
//@input Asset.Material[] introMaterials

//_________________________Director Setup_________________________//
script.subScene = new global.SubScene(script, script.parent);
script.subScene.OnStart = Start;
script.subScene.OnLateStart = OnLateStart;
script.subScene.OnStop = Stop;
script.subScene.SetUpdate(Update);
//__________________________Variables_____________________________//

let enableIntroButton = false;
const introButtonInteraction = script.introButton.getComponent("Component.InteractionComponent");

//________Caller________//

const introPassedCaller = script.subScene.CreateCaller("IntroPassedEvent", null);

//________Listener________//
//________DelayEvent________//

//_________________________Director_Functions_____________________//
function Start() {
  enableIntroButton = true;
  fadeIntroAnim.GoTo(1);
}
function OnLateStart() {}
function Update() {}
function Stop() {
  enableIntroButton = false;
  fadeIntroAnim.Reset();
}
//___________________________Buttons__________________________//

introButtonInteraction.onTouchStart.add(function () {
  if (!enableIntroButton) return;
  enableIntroButton = false;
  fadeIntroAnim.GoTo(0);
});
//___________________________Functions__________________________//

//___________________________Animations_________________________//

const fadeIntroAnim = new Animation(script.getSceneObject(), 0.5, (ratio) => {
  script.introMaterials.forEach((material) => {
    material.mainPass.alphaRatio = ratio;
  });
});

fadeIntroAnim.OnEnd = function (ratio) {
  if (ratio == 0) {
    introPassedCaller.Call();
    script.subScene.CallEnd(null);
  }
};
