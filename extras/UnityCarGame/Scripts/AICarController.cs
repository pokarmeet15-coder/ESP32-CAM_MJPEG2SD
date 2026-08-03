using UnityEngine;
using System.Collections.Generic;

[RequireComponent(typeof(CarController))]
public class AICarController : MonoBehaviour
{
    [Header("Waypoints")]
    [Tooltip("The path of waypoints the AI will follow.")]
    public List<Transform> waypoints;
    [Tooltip("Distance threshold to switch to the next waypoint.")]
    public float waypointThreshold = 8f;

    [Header("AI Driving Behavior")]
    [Tooltip("How fast the AI tries to drive.")]
    public float targetSpeed = 120f;
    [Tooltip("AI braking sensitivity when approaching corners.")]
    public float brakeSensitivity = 0.05f;
    [Tooltip("AI steering sensitivity.")]
    public float steerSensitivity = 1.0f;

    [Header("Sensors & Avoidance (Obstacles & Players)")]
    [Tooltip("Length of the front avoidance raycasts.")]
    public float sensorLength = 20f;
    [Tooltip("Offset position for side sensors.")]
    public Vector3 sensorFrontOffset = new Vector3(0f, 0.5f, 2f);
    [Tooltip("Angle for angled sensors.")]
    public float sensorAngle = 20f;
    [Tooltip("Avoidance strength when an obstacle is detected.")]
    public float avoidanceMultiplier = 1.2f;

    private CarController car;
    private int currentWaypointIndex = 0;
    private bool avoiding = false;
    private float avoidanceSteer = 0f;

    void Start()
    {
        car = GetComponent<CarController>();
        if (waypoints == null || waypoints.Count == 0)
        {
            Debug.LogWarning("No waypoints assigned to AICarController. Finding waypoints in scene automatically...");
            FindWaypointsInScene();
        }
    }

    void FixedUpdate()
    {
        if (waypoints == null || waypoints.Count == 0) return;

        Sensors();
        NavigateWaypoints();
        DriveCar();
    }

    private void FindWaypointsInScene()
    {
        // Fallback: look for game objects tagged "Waypoint" or children of a "WaypointHolder"
        GameObject holder = GameObject.Find("WaypointHolder");
        if (holder != null)
        {
            waypoints = new List<Transform>();
            foreach (Transform child in holder.transform)
            {
                waypoints.Add(child);
            }
        }
    }

    private void NavigateWaypoints()
    {
        if (waypoints.Count == 0) return;

        // Check distance to current waypoint
        float distanceToWaypoint = Vector3.Distance(transform.position, waypoints[currentWaypointIndex].position);
        if (distanceToWaypoint < waypointThreshold)
        {
            // Move to next waypoint
            currentWaypointIndex = (currentWaypointIndex + 1) % waypoints.Count;
        }
    }

    private void DriveCar()
    {
        Vector3 targetPos = waypoints[currentWaypointIndex].position;
        Vector3 localTarget = transform.InverseTransformPoint(targetPos);

        // Steering Calculation
        float steer = (localTarget.x / localTarget.magnitude) * steerSensitivity;

        if (avoiding)
        {
            steer = avoidanceSteer;
        }

        car.steerInput = Mathf.Clamp(steer, -1f, 1f);

        // Throttle and Brake Calculation based on speed and curves
        float speedRatio = car.CurrentSpeedKmH / targetSpeed;

        // If we are approaching a sharp turn (high steering angle), we slow down
        float curveFactor = Mathf.Abs(steer);

        if (curveFactor > 0.3f)
        {
            // Reduce target speed on curves
            float dynamicTargetSpeed = targetSpeed * (1f - (curveFactor * 0.5f));
            if (car.CurrentSpeedKmH > dynamicTargetSpeed)
            {
                car.throttleInput = 0f;
                car.brakeInput = (car.CurrentSpeedKmH - dynamicTargetSpeed) * brakeSensitivity;
            }
            else
            {
                car.throttleInput = 0.5f;
                car.brakeInput = 0f;
            }
        }
        else
        {
            // Straight line - full speed
            if (speedRatio < 1f)
            {
                car.throttleInput = 1f;
                car.brakeInput = 0f;
            }
            else
            {
                car.throttleInput = 0.1f; // maintain speed
                car.brakeInput = 0f;
            }
        }

        // Reversing if stuck
        if (car.CurrentSpeedKmH < 2f && car.throttleInput > 0.5f && Vector3.Angle(transform.forward, targetPos - transform.position) > 45f)
        {
            // We might be stuck against an obstacle. Attempt simple reverse recovery.
            car.throttleInput = -0.5f; // CarController converts backward throttle to Reverse automatically
            car.steerInput = -steer; // Reverse steering direction
        }
    }

    private void Sensors()
    {
        RaycastHit hit;
        Vector3 sensorStartPos = transform.position;
        sensorStartPos += transform.forward * sensorFrontOffset.z;
        sensorStartPos += transform.up * sensorFrontOffset.y;

        avoiding = false;
        avoidanceSteer = 0f;

        float sideOffset = sensorFrontOffset.x == 0 ? 0.8f : sensorFrontOffset.x;

        // Sensor 1: Front Center
        if (Physics.Raycast(sensorStartPos, transform.forward, out hit, sensorLength))
        {
            if (!hit.collider.isTrigger && !hit.collider.CompareTag("Road"))
            {
                avoiding = true;
                if (hit.normal.x > 0)
                {
                    avoidanceSteer = 1f * avoidanceMultiplier;
                }
                else
                {
                    avoidanceSteer = -1f * avoidanceMultiplier;
                }
            }
        }

        // Sensor 2: Front Right
        Vector3 rightSensorPos = sensorStartPos + transform.right * sideOffset;
        if (Physics.Raycast(rightSensorPos, transform.forward, out hit, sensorLength))
        {
            if (!hit.collider.isTrigger && !hit.collider.CompareTag("Road"))
            {
                avoiding = true;
                avoidanceSteer -= 0.5f * avoidanceMultiplier;
            }
        }

        // Sensor 3: Front Right Angled
        if (Physics.Raycast(rightSensorPos, Quaternion.AngleAxis(sensorAngle, transform.up) * transform.forward, out hit, sensorLength * 0.75f))
        {
            if (!hit.collider.isTrigger && !hit.collider.CompareTag("Road"))
            {
                avoiding = true;
                avoidanceSteer -= 0.25f * avoidanceMultiplier;
            }
        }

        // Sensor 4: Front Left
        Vector3 leftSensorPos = sensorStartPos - transform.right * sideOffset;
        if (Physics.Raycast(leftSensorPos, transform.forward, out hit, sensorLength))
        {
            if (!hit.collider.isTrigger && !hit.collider.CompareTag("Road"))
            {
                avoiding = true;
                avoidanceSteer += 0.5f * avoidanceMultiplier;
            }
        }

        // Sensor 5: Front Left Angled
        if (Physics.Raycast(leftSensorPos, Quaternion.AngleAxis(-sensorAngle, transform.up) * transform.forward, out hit, sensorLength * 0.75f))
        {
            if (!hit.collider.isTrigger && !hit.collider.CompareTag("Road"))
            {
                avoiding = true;
                avoidanceSteer += 0.25f * avoidanceMultiplier;
            }
        }

        // Cap avoidance steering
        avoidanceSteer = Mathf.Clamp(avoidanceSteer, -1f, 1f);
    }

    private void OnDrawGizmosSelected()
    {
        // Visual aids in Unity Editor to debug sensors
        Vector3 sensorStartPos = transform.position;
        sensorStartPos += transform.forward * sensorFrontOffset.z;
        sensorStartPos += transform.up * sensorFrontOffset.y;
        float sideOffset = sensorFrontOffset.x == 0 ? 0.8f : sensorFrontOffset.x;

        Gizmos.color = Color.cyan;
        Gizmos.DrawRay(sensorStartPos, transform.forward * sensorLength);

        Vector3 rightSensorPos = sensorStartPos + transform.right * sideOffset;
        Gizmos.DrawRay(rightSensorPos, transform.forward * sensorLength);
        Gizmos.DrawRay(rightSensorPos, Quaternion.AngleAxis(sensorAngle, transform.up) * transform.forward * sensorLength * 0.75f);

        Vector3 leftSensorPos = sensorStartPos - transform.right * sideOffset;
        Gizmos.DrawRay(leftSensorPos, transform.forward * sensorLength);
        Gizmos.DrawRay(leftSensorPos, Quaternion.AngleAxis(-sensorAngle, transform.up) * transform.forward * sensorLength * 0.75f);
    }
}
