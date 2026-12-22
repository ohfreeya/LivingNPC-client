using System;
using System.Collections.Generic;
using UnityEngine;

namespace LivingNPC.Skills
{
    /// <summary>
    /// Data-driven executor for the 8 whitelisted Atomic Effect Primitives (shared with Go backend).
    /// </summary>
    public class AtomicEffectRunner : MonoBehaviour
    {
        private static readonly HashSet<string> AllowedOps = new HashSet<string>
        {
            "ModifyStat", "ApplyStatus", "ForceUI", "PhysicsImpulse",
            "SpawnTrigger", "RevealInfo", "TransferAggro", "SpawnLootOrItem"
        };

        public bool ExecutePrimitive(string op, string targetId, string payloadJson)
        {
            if (!AllowedOps.Contains(op))
            {
                Debug.LogWarning($"[AtomicEffectRunner] Blocked disallowed op: {op}");
                return false;
            }
            Debug.Log($"[AtomicEffectRunner] op={op} target={targetId} payload={payloadJson}");
            return true;
        }
    }
}
