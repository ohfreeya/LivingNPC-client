using System;
using System.Text;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Networking;

namespace LivingNPC.Network
{
    /// <summary>
    /// REST client connecting Unity 6 Client to Go api-server (/api/v1).
    /// </summary>
    public class LivingNpcApiClient : MonoBehaviour
    {
        public string BaseUrl = "http://localhost:8080/api/v1";

        public async Task<string> GetBootstrapCatalogAsync()
        {
            using var req = UnityWebRequest.Get($"{BaseUrl}/catalog/bootstrap");
            var op = req.SendWebRequest();
            while (!op.isDone) await Task.Yield();
            if (req.result != UnityWebRequest.Result.Success)
                throw new Exception($"Catalog fetch failed: {req.error}");
            return req.downloadHandler.text;
        }

        public async Task<string> PostJsonAsync(string path, string jsonBody)
        {
            using var req = new UnityWebRequest($"{BaseUrl}{path}", "POST");
            req.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(jsonBody));
            req.downloadHandler = new DownloadHandlerBuffer();
            req.SetRequestHeader("Content-Type", "application/json");
            var op = req.SendWebRequest();
            while (!op.isDone) await Task.Yield();
            if (req.result != UnityWebRequest.Result.Success)
                throw new Exception($"POST {path} failed: {req.error} ({req.downloadHandler.text})");
            return req.downloadHandler.text;
        }
    }
}
