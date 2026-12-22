using System;
using UnityEngine;

namespace LivingNPC.Core
{
    public enum ControllerMode { ColdAISim, HotPlayer, AuditFrozen }

    /// <summary>
    /// Unified Actor shell: separates Entity State from swappable Brain (Player vs SOP AI).
    /// </summary>
    public class UnifiedActorController : MonoBehaviour
    {
        public string ActorId;
        public string RaceCode = "goblin";
        public string OriginFaction = "order"; // Decoupled: any race can join order or chaos
        public string ActiveRoleCode = "blank_resident";
        [Range(-100, 100)] public int AlignmentScore = 30;
        public long CopperBalance = 50;
        public ControllerMode Mode = ControllerMode.HotPlayer;

        [Header("Dynamic Alignment 3D Visuals")]
        public GameObject GoldenHalo;
        public GameObject RustyTiltedHalo;
        public GameObject MiniDevilHorns;
        public GameObject MiniAngelWings;

        public void ApplyAlignmentVisuals()
        {
            bool orderTraitor = OriginFaction == "order" && AlignmentScore <= -30;
            bool chaosSaint = OriginFaction == "chaos" && AlignmentScore >= 30;

            if (GoldenHalo != null) GoldenHalo.SetActive(!orderTraitor && AlignmentScore >= 30);
            if (RustyTiltedHalo != null) RustyTiltedHalo.SetActive(orderTraitor);
            if (MiniDevilHorns != null) MiniDevilHorns.SetActive(AlignmentScore <= -30);
            if (MiniAngelWings != null) MiniAngelWings.SetActive(chaosSaint);
        }

        public void SetControllerMode(ControllerMode next)
        {
            Mode = next;
            ApplyAlignmentVisuals();
        }
    }
}
