using UnityEngine;

namespace LivingNPC.CameraControl
{
    /// <summary>
    /// 0.6s smooth camera transition between Micro 3D Possession and Macro God-View SOP mode (Tab key).
    /// </summary>
    public class MacroMicroCameraSwitcher : MonoBehaviour
    {
        public Transform TargetActor;
        public Vector3 MicroOffset = new Vector3(0f, 8.5f, -11.5f);
        public Vector3 MacroOffset = new Vector3(4f, 42f, -32f);
        public float TransitionSpeed = 6.0f;
        public bool IsMacroView { get; private set; }

        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.Tab))
            {
                IsMacroView = !IsMacroView;
            }
            if (TargetActor == null) return;

            Vector3 desiredPos = TargetActor.position + (IsMacroView ? MacroOffset : MicroOffset);
            transform.position = Vector3.Lerp(transform.position, desiredPos, Mathf.Clamp01(Time.deltaTime * TransitionSpeed));
            Vector3 lookTarget = TargetActor.position + (IsMacroView ? Vector3.zero : Vector3.up * 1.8f);
            transform.LookAt(lookTarget);
        }
    }
}
