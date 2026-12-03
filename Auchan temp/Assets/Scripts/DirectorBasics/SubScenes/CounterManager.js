//@input SceneObject parent

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"SCORE DISPLAY "}
//@input Component.Text scoreText
// true : "3/4"   false : "3"
//@input bool showTotal = true

//_________________________Director Setup_________________________//
script.subScene = new global.SubScene(script, script.parent);
script.subScene.OnStart = Start;
script.subScene.OnLateStart = OnLateStart;
script.subScene.OnStop = Stop;
script.subScene.SetUpdate(Update);
//__________________________Variables_____________________________//

let score = 0;
let total = 0;

//________Caller________//
//________Listener________//
// sent by Experience.js at the start of the game : number of rounds
const quizzStartListener = script.subScene.CreateListener("quizzStartEvent", OnQuizzStart);
// sent by Experience.js at each answer : points won
const answerListener = script.subScene.CreateListener("answerEvent", OnAnswer);
const endOfQuizzListener = script.subScene.CreateListener("endOfQuizzEvent", OnEndOfQuizz);
//________DelayEvent________//

//_________________________Director_Functions_____________________//
function Start() {}
function OnLateStart() {}
function Update() {}
function Stop() {}
//___________________________Functions__________________________//

function OnQuizzStart(roundCount) {
  score = 0;
  total = roundCount;
  updateScoreText();
}

function OnAnswer(points) {
  score += points;
  print("Score: " + score + "/" + total);
  updateScoreText();
}

function OnEndOfQuizz() {
  print("Final score: " + score + "/" + total);
}

function updateScoreText() {
  if (!script.scoreText) return;
  script.scoreText.text = script.showTotal ? score + "/" + total : "" + score;
}

// lets other scripts read the score (e.g. the Outro)
script.getScore = function () {
  return { score: score, total: total };
};

//___________________________Animations_________________________//
