// moves toward the head during the outro : it must be a child of the perspective camera
//@input SceneObject parent

// The floating elements (Floating_1, Floating_2...), children of the parent, in the order of the textures.
// Each one is placed and tilted in the editor and holds its Image on a child : the script makes it float around that pose.
//@input SceneObject[] floatingElementsParent

// number of elements shown : the first ones of floatingElementsParent, the others are hidden
//@input int floatingCount = 12 {"widget":"slider", "min":0, "max":12, "step":1}

// one texture per element, in the same order (for now the 12 first quizz images)
//@input Asset.Texture[] floatingTextures

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"FLOATING ANIMATION "}
// amplitude of the up and down movement, in cm (the screen is about 94 cm high at the depth of the images)
//@input float floatDistance = 1.2
// amplitude of the rotation sway, in degrees
//@input float floatRotation = 3
// duration of one way (up or down), in seconds : each element gets a slightly different one
//@input float floatDuration = 2
// duration of the fade in, in seconds (same as the outro texts)
//@input float fadeDuration = 1

//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"HEAD FOLLOW "}
// object with a Head component (Head Center), enabled during the outro
//@input SceneObject headCenter
// how far the elements go toward the head : 0 = they stay in place, 1 = the layout is centered on the head
//@input float headFollow = 1 {"widget":"slider", "min":0, "max":1, "step":0.05}
// lerp speed toward the head : higher = they catch up faster, 0 = they don't move
//@input float headLerpSpeed = 3

//_________________________Director Setup_________________________//
script.subScene = new global.SubScene(script, script.parent);
script.subScene.OnStart = Start;
script.subScene.OnLateStart = OnLateStart;
script.subScene.OnStop = Stop;
script.subScene.SetUpdate(Update);
//__________________________Variables_____________________________//

const DEG_TO_RAD = Math.PI / 180;

const floatingElements = [];

// head follow : the parent slides in the plane of the images, toward the point that is right behind the head center on screen
const parentTransform = script.parent.getTransform();
const restPosition = parentTransform.getLocalPosition();
// distance between the camera and the plane of the images, measured on the first element
let elementsDepth = 0;
let faceTracked = false;

//________Caller________//
//________Listener________//
//________DelayEvent________//

//________Face events________//
// outside the subscene so the face state stays up to date before the outro
const faceFoundEvent = script.createEvent("FaceFoundEvent");
faceFoundEvent.faceIndex = 0;
faceFoundEvent.bind(() => {
  faceTracked = true;
});
const faceLostEvent = script.createEvent("FaceLostEvent");
faceLostEvent.faceIndex = 0;
faceLostEvent.bind(() => {
  faceTracked = false;
});

//_________________________Director_Functions_____________________//
function Start() {
  // already on the head when the outro appears
  followHead(true);
}
function OnLateStart() {
  // fades in with the outro texts
  floatingElements.forEach((element) => {
    element.show();
  });
}
function Update() {
  followHead(false);
}
function Stop() {
  floatingElements.forEach((element) => {
    element.hide();
  });
}
//___________________________Functions__________________________//

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

// returns the Image of the object, or of its first child that has one
function findImage(sceneObject) {
  const image = sceneObject.getComponent("Component.Image");
  if (image) return image;
  for (let i = 0; i < sceneObject.getChildrenCount(); i++) {
    const childImage = findImage(sceneObject.getChild(i));
    if (childImage) return childImage;
  }
  return null;
}

// position of the parent that puts the center of the layout right behind the head center on screen (rest position if no face)
function getHeadTarget() {
  if (!script.headCenter || !faceTracked || elementsDepth <= 0) return restPosition;

  // head center in the camera space (the parent of the parent)
  const headWorld = script.headCenter.getTransform().getWorldPosition();
  const headLocal = script.parent.hasParent()
    ? script.parent.getParent().getTransform().getInvertedWorldTransform().multiplyPoint(headWorld)
    : headWorld;
  if (headLocal.z > -1) return restPosition;

  // projected on the plane of the images
  const projection = elementsDepth / -headLocal.z;
  const offset = new vec3(headLocal.x * projection, headLocal.y * projection, 0);
  return restPosition.add(offset.uniformScale(script.headFollow));
}

// lerps the parent toward the head, instant = jumps right on it
function followHead(instant) {
  const target = getHeadTarget();
  const ratio = instant ? 1 : 1 - Math.exp(-script.headLerpSpeed * getDeltaTime());
  parentTransform.setLocalPosition(vec3.lerp(parentTransform.getLocalPosition(), target, ratio));
}

//___________________________Animations_________________________//

//__________________________Classes_____________________________//

class FloatingElement {
  constructor(sceneObject, texture) {
    this._sceneObject = sceneObject;

    // Transform : the pose set in the editor is the center of the movement
    this._transform = this._sceneObject.getTransform();
    this._basePosition = this._transform.getLocalPosition();
    this._baseRotation = this._transform.getLocalRotation();

    // Image : its own material, so each element can have its own texture and its own fade
    this._image = findImage(this._sceneObject);
    this._material = null;
    if (this._image) {
      this._material = this._image.mainMaterial.clone();
      this._image.mainMaterial = this._material;
      if (texture) {
        this._material.mainPass.baseTex = texture;
      }
      this._baseColor = this._material.mainPass.baseColor;
    } else {
      print("WARNING: FloatingElements : no Image found in " + this._sceneObject.name);
    }

    // floating : up and down movement, a bit tilted, with a rotation sway in a random direction
    const direction = randomRange(-30, 30) * DEG_TO_RAD;
    this._floatX = Math.sin(direction) * script.floatDistance;
    this._floatY = Math.cos(direction) * script.floatDistance;
    this._floatRotation = (Math.random() < 0.5 ? -1 : 1) * script.floatRotation * DEG_TO_RAD;

    this.anims = {
      float: null,
      fade: null,
    };
    this.initAnimations();

    // hidden until the outro starts
    this.anims.fade.Reset();

    // starts at a random point of the movement so the elements never move together
    const startRatio = Math.random();
    this.applyFloat(this.anims.float.Easing(startRatio));
    this.anims.float.Start(-1, startRatio);
  }

  // distance between the camera and the image, in the camera space (the parent of the parent)
  getDepth() {
    if (!this._image || !script.parent.hasParent()) return 0;
    const imageWorld = this._image.getSceneObject().getTransform().getWorldPosition();
    const cameraSpace = script.parent.getParent().getTransform().getInvertedWorldTransform();
    return -cameraSpace.multiplyPoint(imageWorld).z;
  }

  show() {
    this.anims.fade.GoTo(1);
  }

  hide() {
    this.anims.fade.Reset();
  }

  // ratio 0 → 1 : from one end of the movement to the other
  applyFloat(ratio) {
    const t = ratio * 2 - 1;
    this._transform.setLocalPosition(this._basePosition.add(new vec3(t * this._floatX, t * this._floatY, 0)));
    this._transform.setLocalRotation(
      this._baseRotation.multiply(quat.angleAxis(t * this._floatRotation, vec3.forward())),
    );
  }

  applyAlpha(alpha) {
    if (!this._material) return;
    const color = this._baseColor;
    this._material.mainPass.baseColor = new vec4(color.x, color.y, color.z, color.w * alpha);
  }

  initAnimations() {
    // Float animation : each element has its own pace
    const duration = script.floatDuration * randomRange(0.8, 1.25);
    this.anims.float = new Animation(
      script.getSceneObject(),
      duration,
      (ratio) => {
        this.applyFloat(ratio);
      },
      RepeatMode.PingPong,
    );
    this.anims.float.Easing = SinusoidalInOut;

    // Fade animation
    this.anims.fade = new Animation(script.getSceneObject(), script.fadeDuration, (ratio) => {
      this.applyAlpha(ratio);
    });
  }
}

function Instantiation() {
  const elementCount = script.floatingElementsParent.length;
  if (elementCount === 0) {
    print("WARNING: FloatingElements : floatingElementsParent is empty, nothing floats");
    return;
  }
  if (script.floatingCount > elementCount) {
    print(
      "WARNING: FloatingElements : floatingCount is " +
        script.floatingCount +
        " but there are only " +
        elementCount +
        " elements in floatingElementsParent",
    );
  }
  const count = Math.min(Math.max(script.floatingCount, 0), elementCount);
  if (script.floatingTextures.length < count) {
    print(
      "WARNING: FloatingElements : " +
        script.floatingTextures.length +
        " textures for " +
        count +
        " elements, the others keep the texture of their material",
    );
  }
  if (!script.headCenter) {
    print("WARNING: FloatingElements : headCenter is missing, the elements don't follow the head");
  }

  script.floatingElementsParent.forEach((sceneObject, index) => {
    if (!sceneObject) {
      print("WARNING: FloatingElements : floatingElementsParent " + index + " is empty");
      return;
    }
    // only the first floatingCount elements are shown
    if (index >= count) {
      sceneObject.enabled = false;
      return;
    }
    sceneObject.enabled = true;
    floatingElements.push(new FloatingElement(sceneObject, script.floatingTextures[index]));
  });

  if (floatingElements.length > 0) {
    elementsDepth = floatingElements[0].getDepth();
  }
}

Instantiation();
