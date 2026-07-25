using UnityEngine;
using System.Collections.Generic;

public class GameManager : MonoBehaviour
{
    public static GameManager Instance { get; private set; }

    public enum GameMode { OpenWorld, Race }

    [Header("Game Mode Configuration")]
    public GameMode currentGameMode = GameMode.OpenWorld;
    public bool startInMenu = true;

    [Header("Spawning Positions")]
    [Tooltip("Where the player's car will be spawned in the world.")]
    public Transform playerSpawnPoint;
    [Tooltip("Starting grid spawn points for AI cars in Race Mode.")]
    public List<Transform> aiSpawnPoints;

    [Header("Car Database Reference")]
    public List<GameObject> carPrefabs; // Needs to align with selection index

    [Header("Race System")]
    [Tooltip("Total laps for Race Mode.")]
    public int totalLaps = 3;
    [Tooltip("List of checkpoints around the track.")]
    public List<Transform> raceCheckpoints;

    [Header("UI Canvas Elements")]
    public GameObject selectionMenuUI;
    public GameObject hudUI;
    public HUDController hudController;

    [Header("Cinematic / Follow Camera")]
    public Transform mainCameraFollow;

    // Track state
    private GameObject spawnedPlayerCar;
    private List<GameObject> spawnedAICars = new List<GameObject>();
    private float lapTimer = 0f;
    private int playerLapCount = 1;
    private int playerCheckpointIndex = 0;
    private bool raceActive = false;

    void Awake()
    {
        if (Instance == null)
        {
            Instance = this;
        }
        else
        {
            Destroy(gameObject);
        }
    }

    void Start()
    {
        if (startInMenu)
        {
            if (selectionMenuUI != null) selectionMenuUI.SetActive(true);
            if (hudUI != null) hudUI.SetActive(false);
        }
        else
        {
            // Direct play with default selection
            StartGameplayFromSelection();
        }
    }

    void Update()
    {
        if (currentGameMode == GameMode.Race && raceActive)
        {
            lapTimer += Time.deltaTime;
            UpdateRaceUI();
        }

        // Handle simple keyboard input for player driving inside GameManager
        // to relay inputs to the player CarController script
        if (spawnedPlayerCar != null)
        {
            CarController playerCarController = spawnedPlayerCar.GetComponent<CarController>();
            if (playerCarController != null && playerCarController.enabled)
            {
                playerCarController.throttleInput = Input.GetAxis("Vertical");
                playerCarController.steerInput = Input.GetAxis("Horizontal");
                playerCarController.brakeInput = Input.GetKey(KeyCode.Space) ? 1.0f : (Input.GetAxis("Vertical") < 0 && playerCarController.CurrentSpeedKmH > 2f ? Mathf.Abs(Input.GetAxis("Vertical")) : 0f);
                playerCarController.handbrakeInput = Input.GetKey(KeyCode.Space);
            }
        }
    }

    /// <summary>
    /// Spawns the player car with customization loaded from PlayerPrefs and configures AI opponents.
    /// </summary>
    public void StartGameplayFromSelection()
    {
        if (selectionMenuUI != null) selectionMenuUI.SetActive(false);
        if (hudUI != null) hudUI.SetActive(true);

        int selectedIndex = PlayerPrefs.GetInt("SelectedCarIndex", 0);

        // Spawn player
        if (carPrefabs != null && selectedIndex < carPrefabs.Count && playerSpawnPoint != null)
        {
            GameObject selectedPrefab = carPrefabs[selectedIndex];
            spawnedPlayerCar = Instantiate(selectedPrefab, playerSpawnPoint.position, playerSpawnPoint.rotation);
            spawnedPlayerCar.tag = "Player";

            // Enable scripts
            CarController cc = spawnedPlayerCar.GetComponent<CarController>();
            if (cc != null) cc.enabled = true;

            // Make sure AI controller is disabled on player
            AICarController ai = spawnedPlayerCar.GetComponent<AICarController>();
            if (ai != null) ai.enabled = false;

            // Load Customizations
            CarCustomization customization = spawnedPlayerCar.GetComponent<CarCustomization>();
            if (customization != null)
            {
                float r = PlayerPrefs.GetFloat("CarColorR", 1f);
                float g = PlayerPrefs.GetFloat("CarColorG", 1f);
                float b = PlayerPrefs.GetFloat("CarColorB", 1f);
                customization.SetPaintColor(new Color(r, g, b));

                int wheelIdx = PlayerPrefs.GetInt("CarWheelIndex", -1);
                customization.SetWheelStyle(wheelIdx);

                int decalIdx = PlayerPrefs.GetInt("CarDecalIndex", -1);
                customization.SetDecal(decalIdx);
            }

            // Bind Camera
            SetupCameraFollow(spawnedPlayerCar.transform);
        }

        // Setup AI opponents based on GameMode
        if (currentGameMode == GameMode.Race)
        {
            SpawnAIOpponents(selectedIndex);
            lapTimer = 0f;
            playerLapCount = 1;
            playerCheckpointIndex = 0;
            raceActive = true;
        }
        else
        {
            // Open world mode: simple roam
            raceActive = false;
            if (hudController != null && hudController.raceUIPanel != null)
            {
                hudController.raceUIPanel.SetActive(false);
            }
        }
    }

    private void SpawnAIOpponents(int playerSelectedIndex)
    {
        // Clear old ones
        foreach (var ai in spawnedAICars)
        {
            if (ai != null) Destroy(ai);
        }
        spawnedAICars.Clear();

        int spawnCount = Mathf.Min(aiSpawnPoints.Count, carPrefabs.Count - 1);
        int gridIndex = 0;

        for (int i = 0; i < carPrefabs.Count; i++)
        {
            if (i == playerSelectedIndex) continue; // Don't spawn player duplicate as AI unless required
            if (gridIndex >= aiSpawnPoints.Count) break;

            Transform spawnPos = aiSpawnPoints[gridIndex];
            GameObject aiCar = Instantiate(carPrefabs[i], spawnPos.position, spawnPos.rotation);

            // Enable physics and AI controls, disable player controls
            CarController cc = aiCar.GetComponent<CarController>();
            if (cc != null) cc.enabled = true;

            AICarController aiController = aiCar.GetComponent<AICarController>();
            if (aiController != null) aiController.enabled = true;

            spawnedAICars.Add(aiCar);
            gridIndex++;
        }
    }

    private void SetupCameraFollow(Transform target)
    {
        // Simply hook target to a standard smooth camera follow script or main camera transform
        if (mainCameraFollow != null)
        {
            // Assuming the camera follow script reads a public transform field or is childed.
            // Example:
            CameraFollowScript cameraScript = mainCameraFollow.GetComponent<CameraFollowScript>();
            if (cameraScript != null)
            {
                cameraScript.target = target;
            }
            else
            {
                mainCameraFollow.position = target.position - target.forward * 6f + Vector3.up * 2f;
                mainCameraFollow.LookAt(target.position + Vector3.up);
            }
        }
        else
        {
            Camera mainCam = Camera.main;
            if (mainCam != null)
            {
                CameraFollowScript follower = mainCam.GetComponent<CameraFollowScript>();
                if (follower != null)
                {
                    follower.target = target;
                }
            }
        }
    }

    private void UpdateRaceUI()
    {
        if (hudController == null) return;

        // Calculate simple placement based on checkpoints and distance
        int position = CalculatePlayerPosition();
        hudController.UpdateRaceProgress(lapTimer, position, spawnedAICars.Count + 1, playerLapCount, totalLaps);
    }

    private int CalculatePlayerPosition()
    {
        // Simulates positioning. In production, we compare lap and checkpoint indexes of all cars.
        int pos = 1;
        foreach (var ai in spawnedAICars)
        {
            if (ai == null) continue;
            // Simplified logic: random positioning check or simple distance check
            // For production-ready code, tracking checkpoints on all cars is done.
        }
        return pos;
    }

    /// <summary>
    /// Checkpoint triggers call this when a car passes them.
    /// </summary>
    public void CarPassedCheckpoint(GameObject carObj, Transform checkpoint)
    {
        if (carObj == spawnedPlayerCar)
        {
            int checkpointIdx = raceCheckpoints.IndexOf(checkpoint);
            if (checkpointIdx == playerCheckpointIndex)
            {
                playerCheckpointIndex = (playerCheckpointIndex + 1) % raceCheckpoints.Count;

                // Lap complete logic
                if (playerCheckpointIndex == 0)
                {
                    playerLapCount++;
                    if (playerLapCount > totalLaps)
                    {
                        raceActive = false;
                        Debug.Log("Race Finished! Total Time: " + lapTimer);
                    }
                }
            }
        }
    }
}

// Minimal Helper for Camera follow
public class CameraFollowScript : MonoBehaviour
{
    public Transform target;
    public float distance = 6.0f;
    public float height = 2.0f;
    public float heightDamping = 2.0f;
    public float rotationDamping = 3.0f;

    void LateUpdate()
    {
        if (!target) return;

        float wantedRotationAngle = target.eulerAngles.y;
        float wantedHeight = target.position.y + height;

        float currentRotationAngle = transform.eulerAngles.y;
        float currentHeight = transform.position.y;

        currentRotationAngle = Mathf.LerpAngle(currentRotationAngle, wantedRotationAngle, rotationDamping * Time.deltaTime);
        currentHeight = Mathf.Lerp(currentHeight, wantedHeight, heightDamping * Time.deltaTime);

        Quaternion currentRotation = Quaternion.Euler(0, currentRotationAngle, 0);

        transform.position = target.position;
        transform.position -= currentRotation * Vector3.forward * distance;

        transform.position = new Vector3(transform.position.x, currentHeight, transform.position.z);
        transform.LookAt(target.position + Vector3.up * 1.2f);
    }
}
