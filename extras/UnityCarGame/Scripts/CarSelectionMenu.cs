using UnityEngine;
using UnityEngine.UI;
using System.Collections.Generic;

public class CarSelectionMenu : MonoBehaviour
{
    [System.Serializable]
    public struct CarSelectionData
    {
        public string carName;
        public GameObject carPrefab;
        public Sprite carPreviewIcon;
        public float speedRating;      // 0 to 1 value for UI slider/bar
        public float handlingRating;   // 0 to 1 value
        public float powerRating;      // 0 to 1 value
    }

    [Header("Car Database")]
    public List<CarSelectionData> carDatabase;
    [Tooltip("The spawn point where the car preview will be displayed in the menu.")]
    public Transform previewSpawnPoint;

    [Header("UI Panels")]
    public GameObject selectionPanel;
    public GameObject customizationPanel;

    [Header("UI Details Elements")]
    public Text carNameText;
    public Image speedBar;
    public Image handlingBar;
    public Image powerBar;

    [Header("Customization UI Elements")]
    public Slider rColorSlider;
    public Slider gColorSlider;
    public Slider bColorSlider;
    public Dropdown wheelDropdown;
    public Dropdown decalDropdown;

    private int currentCarIndex = 0;
    private GameObject currentSpawnedPreview;
    private CarCustomization currentCustomization;

    void Start()
    {
        if (carDatabase == null || carDatabase.Count == 0)
        {
            Debug.LogError("No cars in the Car Database!");
            return;
        }

        SpawnCarPreview(currentCarIndex);
        UpdateUI();

        // Listeners for customization color changes
        if (rColorSlider != null) rColorSlider.onValueChanged.AddListener(delegate { OnColorSliderChanged(); });
        if (gColorSlider != null) gColorSlider.onValueChanged.AddListener(delegate { OnColorSliderChanged(); });
        if (bColorSlider != null) bColorSlider.onValueChanged.AddListener(delegate { OnColorSliderChanged(); });

        if (wheelDropdown != null) wheelDropdown.onValueChanged.AddListener(delegate { OnWheelDropdownChanged(); });
        if (decalDropdown != null) decalDropdown.onValueChanged.AddListener(delegate { OnDecalDropdownChanged(); });
    }

    public void NextCar()
    {
        currentCarIndex = (currentCarIndex + 1) % carDatabase.Count;
        SpawnCarPreview(currentCarIndex);
        UpdateUI();
    }

    public void PreviousCar()
    {
        currentCarIndex--;
        if (currentCarIndex < 0) currentCarIndex = carDatabase.Count - 1;
        SpawnCarPreview(currentCarIndex);
        UpdateUI();
    }

    private void SpawnCarPreview(int index)
    {
        if (currentSpawnedPreview != null)
        {
            Destroy(currentSpawnedPreview);
        }

        GameObject prefab = carDatabase[index].carPrefab;
        if (prefab != null && previewSpawnPoint != null)
        {
            currentSpawnedPreview = Instantiate(prefab, previewSpawnPoint.position, previewSpawnPoint.rotation, previewSpawnPoint);

            // Disable physics / controls on menu preview car
            Rigidbody rb = currentSpawnedPreview.GetComponent<Rigidbody>();
            if (rb != null) rb.isKinematic = true;

            CarController controller = currentSpawnedPreview.GetComponent<CarController>();
            if (controller != null) controller.enabled = false;

            AICarController aiController = currentSpawnedPreview.GetComponent<AICarController>();
            if (aiController != null) aiController.enabled = false;

            currentCustomization = currentSpawnedPreview.GetComponent<CarCustomization>();

            // Setup dropdown menus
            PopulateDropdowns();
        }
    }

    private void UpdateUI()
    {
        if (currentCarIndex < 0 || currentCarIndex >= carDatabase.Count) return;

        CarSelectionData data = carDatabase[currentCarIndex];
        if (carNameText != null) carNameText.text = data.carName;
        if (speedBar != null) speedBar.fillAmount = data.speedRating;
        if (handlingBar != null) handlingBar.fillAmount = data.handlingRating;
        if (powerBar != null) powerBar.fillAmount = data.powerRating;
    }

    private void PopulateDropdowns()
    {
        if (currentCustomization == null) return;

        // Wheels
        if (wheelDropdown != null)
        {
            wheelDropdown.ClearOptions();
            List<string> options = new List<string> { "Stock Wheels" };
            foreach (var wheel in currentCustomization.availableWheels)
            {
                options.Add(wheel.wheelName);
            }
            wheelDropdown.AddOptions(options);
            wheelDropdown.value = currentCustomization.CurrentWheelIndex + 1;
        }

        // Decals
        if (decalDropdown != null)
        {
            decalDropdown.ClearOptions();
            List<string> options = new List<string> { "No Decal" };
            for (int i = 0; i < currentCustomization.decalObjects.Count; i++)
            {
                options.Add("Decal " + (i + 1));
            }
            decalDropdown.AddOptions(options);
            decalDropdown.value = currentCustomization.CurrentDecalIndex + 1;
        }
    }

    public void OnColorSliderChanged()
    {
        if (currentCustomization == null) return;

        float r = rColorSlider != null ? rColorSlider.value : 1f;
        float g = gColorSlider != null ? gColorSlider.value : 1f;
        float b = bColorSlider != null ? bColorSlider.value : 1f;

        currentCustomization.SetPaintColor(new Color(r, g, b));
    }

    public void OnWheelDropdownChanged()
    {
        if (currentCustomization == null || wheelDropdown == null) return;

        int selectedWheel = wheelDropdown.value - 1; // Convert index to our format (-1 for Stock)
        currentCustomization.SetWheelStyle(selectedWheel);
    }

    public void OnDecalDropdownChanged()
    {
        if (currentCustomization == null || decalDropdown == null) return;

        int selectedDecal = decalDropdown.value - 1; // Convert index to our format (-1 for None)
        currentCustomization.SetDecal(selectedDecal);
    }

    /// <summary>
    /// Open the customization submenu.
    /// </summary>
    public void OpenCustomization()
    {
        if (selectionPanel != null) selectionPanel.SetActive(false);
        if (customizationPanel != null) customizationPanel.SetActive(true);
    }

    /// <summary>
    /// Go back to main selection menu from customization.
    /// </summary>
    public void BackToSelection()
    {
        if (selectionPanel != null) selectionPanel.SetActive(true);
        if (customizationPanel != null) customizationPanel.SetActive(false);
    }

    /// <summary>
    /// Finalizes selection and starts the game with selected car.
    /// </summary>
    public void SelectAndPlay()
    {
        // Store selected index and customization parameters in PlayerPrefs to read in GameManager
        PlayerPrefs.SetInt("SelectedCarIndex", currentCarIndex);

        if (currentCustomization != null)
        {
            Color color = currentCustomization.CurrentPaintColor;
            PlayerPrefs.SetFloat("CarColorR", color.r);
            PlayerPrefs.SetFloat("CarColorG", color.g);
            PlayerPrefs.SetFloat("CarColorB", color.b);
            PlayerPrefs.SetInt("CarWheelIndex", currentCustomization.CurrentWheelIndex);
            PlayerPrefs.SetInt("CarDecalIndex", currentCustomization.CurrentDecalIndex);
        }

        PlayerPrefs.Save();

        // Load Open World or Race scene
        // UnityEngine.SceneManagement.SceneManager.LoadScene("GameplayScene");
        Debug.Log("Starting game with: " + carDatabase[currentCarIndex].carName);

        // If directly integrated into a single scene, we trigger GameManager spawn
        GameManager gm = FindObjectOfType<GameManager>();
        if (gm != null)
        {
            gm.StartGameplayFromSelection();
            gameObject.SetActive(false); // Hide Menu
        }
    }
}
