//@input SceneObject parent
//@input Asset.Material matBackgroundV02

//_________________________Director Setup_________________________//
script.subScene = new global.SubScene(script, script.parent);
script.subScene.OnStart = Start;
script.subScene.OnLateStart = OnLateStart;
script.subScene.OnStop = Stop;
script.subScene.SetUpdate(Update);
//__________________________Variables_____________________________//

const MIX_STEP = 0.2;
let currentMixRatio = 0;

//________Caller________//
//________Listener________//
const introPassedListener = script.subScene.CreateListener("IntroPassedEvent", OnIntroPassed);
// const headMoveListener = script.subScene.CreateListener("headMoveEvent", OnHeadMove);
const nextQuestionListener = script.subScene.CreateListener("nextQuestionEvent", OnHeadMove);

const endOfQuizzListener = script.subScene.CreateListener("endOfQuizzEvent", OnEndOfQuizz);

//________DelayEvent________//

//_________________________Director_Functions_____________________//
function Start() {}
function OnLateStart() {}
function Update() {}
function Stop() {
  currentMixRatio = 0;
  mixAnim.Reset();
}
//___________________________Functions__________________________//
function OnIntroPassed() {
  incrementMixRatio();
}

function OnHeadMove(value) {
  incrementMixRatio();
}

function OnEndOfQuizz() {
  incrementMixRatio();
}
//___________________________Animations_________________________//

const mixAnim = new Animation(script.getSceneObject(), 2, (ratio) => {
  script.matBackgroundV02.mainPass.mixRatio = ratio;
});

mixAnim.OnEnd = function (ratio) {
  if (ratio === 1) {
    // comportement de fin si besoin
  }
};

function incrementMixRatio() {
  currentMixRatio = Math.min(currentMixRatio + MIX_STEP, 1);
  print("increment to : " + currentMixRatio);
  mixAnim.GoTo(currentMixRatio);
}
