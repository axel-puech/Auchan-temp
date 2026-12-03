//@input SceneObject parent
//@input Asset.Material matBackground
//@input Asset.Texture[] textureBackground

//_________________________Director Setup_________________________//
script.subScene = new global.SubScene(script, script.parent);
script.subScene.OnStart = Start;
script.subScene.OnLateStart = OnLateStart;
script.subScene.OnStop = Stop;
script.subScene.SetUpdate(Update);
//__________________________Variables_____________________________//

let currentRound = 0;
let quizzEnded = false;

//________Caller________//
//________Listener________//
const introPassedListener = script.subScene.CreateListener("IntroPassedEvent", OnIntroPassed);
// const headMoveListener = script.subScene.CreateListener("headMoveEvent", OnHeadMove);
const nextQuestionListener = script.subScene.CreateListener("nextQuestionEvent", OnHeadMove);

const endOfQuizzListener = script.subScene.CreateListener("endOfQuizzEvent", OnEndOfQuizz);

//________DelayEvent________//

//_________________________Director_Functions_____________________//
function Start() {
  setTexture(currentRound);
}
function OnLateStart() {}
function Update() {}
function Stop() {
  mixAnim.Reset();
  quizzEnded = false;
  currentRound = 0;
}
//___________________________Functions__________________________//

function OnIntroPassed() {
  mixAnim.GoTo(1);
}

function setTexture(id) {
  script.matBackground.mainPass.textureA = script.textureBackground[id];
  if (quizzEnded) return;
  script.matBackground.mainPass.textureB = script.textureBackground[id + 1];
}

function OnHeadMove(value) {
  if (value === 0) return;
  mixAnim.GoTo(1);
}

function OnEndOfQuizz() {
  quizzEnded = true;
  mixAnim.GoTo(1);
}

//___________________________Animations_________________________//

const mixAnim = new Animation(script.getSceneObject(), 0.5, (ratio) => {
  script.matBackground.mainPass.mixRatio = ratio;
});

mixAnim.OnEnd = function (ratio) {
  if (ratio === 1) {
    currentRound++;

    setTexture(currentRound);

    mixAnim.Reset();
  }
};
