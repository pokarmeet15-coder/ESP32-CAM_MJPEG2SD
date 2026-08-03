using UnityEngine;
using UnityEngine.UI;

public class HUDController : MonoBehaviour
{
    [Header("Target Vehicle")]
    public CarController targetCar;

    [Header("UI Indicators")]
    [Tooltip("Text element for speed display.")]
    public Text speedometerText;
    [Tooltip("Visual dial or dial image representing tachometer.")]
    public Image tachometerDial;
    [Tooltip("Text element for gear display.")]
    public Text gearText;

    [Header("Race Progression UI (Optional)")]
    public GameObject raceUIPanel;
    public Text lapTimerText;
    public Text positionText;
    public Text lapCounterText;

    [Header("Control Diagnostics UI")]
    public Image throttlePedalFill;
    public Image brakePedalFill;
    public RectTransform steeringWheelVisual;

    void Update()
    {
        if (targetCar == null)
        {
            // Try to find the active player car in the scene
            FindActivePlayerCar();
            return;
        }

        UpdateHUD();
    }

    private void FindActivePlayerCar()
    {
        GameObject playerObj = GameObject.FindGameObjectWithTag("Player");
        if (playerObj != null)
        {
            targetCar = playerObj.GetComponent<CarController>();
        }
    }

    private void UpdateHUD()
    {
        // 1. Speedometer
        if (speedometerText != null)
        {
            speedometerText.text = Mathf.RoundToInt(targetCar.CurrentSpeedKmH).ToString() + " KM/H";
        }

        // 2. Gearbox Text
        if (gearText != null)
        {
            int gear = targetCar.CurrentGear;
            if (gear > 0)
            {
                gearText.text = "G: " + gear.ToString();
            }
            else if (gear < 0)
            {
                gearText.text = "G: R";
            }
            else
            {
                gearText.text = "G: N";
            }
        }

        // 3. Engine Tachometer (RPM representation)
        if (tachometerDial != null)
        {
            float rpmRatio = (targetCar.EngineRPM - targetCar.idleRPM) / (targetCar.maxRPM - targetCar.idleRPM);
            tachometerDial.fillAmount = Mathf.Clamp01(rpmRatio);
        }

        // 4. Control input visualizers (For quick testing/validation of handling mechanics)
        if (throttlePedalFill != null)
        {
            throttlePedalFill.fillAmount = Mathf.Clamp01(targetCar.throttleInput);
        }

        if (brakePedalFill != null)
        {
            brakePedalFill.fillAmount = Mathf.Clamp01(targetCar.brakeInput);
        }

        if (steeringWheelVisual != null)
        {
            // Rotate steering visual according to input
            steeringWheelVisual.localRotation = Quaternion.Euler(0, 0, -targetCar.steerInput * 90f);
        }
    }

    /// <summary>
    /// Updates AI and lap positions in the UI from the GameManager.
    /// </summary>
    public void UpdateRaceProgress(float currentLapTime, int playerPos, int totalRacers, int lapCount, int totalLaps)
    {
        if (raceUIPanel != null && !raceUIPanel.activeSelf)
        {
            raceUIPanel.SetActive(true);
        }

        if (lapTimerText != null)
        {
            int minutes = Mathf.FloorToInt(currentLapTime / 60F);
            int seconds = Mathf.FloorToInt(currentLapTime - minutes * 60);
            float fraction = (currentLapTime * 100) % 100;
            lapTimerText.text = string.Format("{0:00}:{1:00}:{2:00}", minutes, seconds, fraction);
        }

        if (positionText != null)
        {
            positionText.text = playerPos.ToString() + " / " + totalRacers.ToString();
        }

        if (lapCounterText != null)
        {
            lapCounterText.text = "LAP: " + lapCount.ToString() + " / " + totalLaps.ToString();
        }
    }
}
