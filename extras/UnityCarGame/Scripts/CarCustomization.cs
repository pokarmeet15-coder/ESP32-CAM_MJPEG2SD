using UnityEngine;
using System.Collections.Generic;

public class CarCustomization : MonoBehaviour
{
    [System.Serializable]
    public struct WheelSet
    {
        public string wheelName;
        public GameObject wheelPrefab; // Mesh prefab for custom wheels
    }

    [Header("Paint Settings")]
    [Tooltip("The Renderer containing the car's body material.")]
    public Renderer carBodyRenderer;
    [Tooltip("The index of the material in the body renderer that corresponds to the paint color.")]
    public int paintMaterialIndex = 0;

    [Header("Wheel Customization")]
    [Tooltip("List of available custom wheel meshes.")]
    public List<WheelSet> availableWheels;
    [Tooltip("The parent Transforms of the wheel meshes on the car (Front-Left, Front-Right, Rear-Left, Rear-Right).")]
    public List<Transform> wheelMeshParents;

    [Header("Decal Settings")]
    [Tooltip("List of gameobjects corresponding to different decal overlays on the car body.")]
    public List<GameObject> decalObjects;

    // Active Customization State
    public Color CurrentPaintColor { get; private set; } = Color.white;
    public int CurrentWheelIndex { get; private set; } = -1; // -1 means stock wheels
    public int CurrentDecalIndex { get; private set; } = -1; // -1 means no decals

    /// <summary>
    /// Changes the paint color of the car body.
    /// </summary>
    public void SetPaintColor(Color color)
    {
        CurrentPaintColor = color;
        if (carBodyRenderer != null && carBodyRenderer.materials.Length > paintMaterialIndex)
        {
            carBodyRenderer.materials[paintMaterialIndex].color = color;
        }
    }

    /// <summary>
    /// Swaps the wheels to the chosen index in the availableWheels list.
    /// </summary>
    public void SetWheelStyle(int wheelIndex)
    {
        if (wheelIndex < -1 || wheelIndex >= availableWheels.Count) return;

        CurrentWheelIndex = wheelIndex;

        // If -1, we can revert to the stock wheels or do nothing if custom wheels aren't spawned.
        if (wheelIndex == -1)
        {
            // Clear custom wheels and show stock wheels (assuming they were part of the hierarchy)
            foreach (var parent in wheelMeshParents)
            {
                // Clear any spawned wheel meshes
                foreach (Transform child in parent)
                {
                    Destroy(child.gameObject);
                }
            }
            return;
        }

        GameObject selectedWheelPrefab = availableWheels[wheelIndex].wheelPrefab;
        if (selectedWheelPrefab == null) return;

        for (int i = 0; i < wheelMeshParents.Count; i++)
        {
            Transform parent = wheelMeshParents[i];

            // Clear existing children in parent
            foreach (Transform child in parent)
            {
                Destroy(child.gameObject);
            }

            // Instantiate new wheel mesh
            GameObject newWheel = Instantiate(selectedWheelPrefab, parent.position, parent.rotation, parent);
            newWheel.transform.localScale = Vector3.one;

            // In Unity, right-side wheels sometimes need to be rotated 180 degrees depending on the mesh orientation.
            // We can adjust orientation if needed, e.g. based on parent local position or standard conventions.
            if (parent.localPosition.x > 0)
            {
                newWheel.transform.Rotate(0, 180, 0);
            }
        }
    }

    /// <summary>
    /// Toggles or activates a specific decal mesh overlay.
    /// </summary>
    public void SetDecal(int decalIndex)
    {
        CurrentDecalIndex = decalIndex;

        for (int i = 0; i < decalObjects.Count; i++)
        {
            if (decalObjects[i] != null)
            {
                decalObjects[i].SetActive(i == decalIndex);
            }
        }
    }

    /// <summary>
    /// Helper to clear all decals.
    /// </summary>
    public void ClearDecals()
    {
        CurrentDecalIndex = -1;
        foreach (var decal in decalObjects)
        {
            if (decal != null)
            {
                decal.SetActive(false);
            }
        }
    }
}
