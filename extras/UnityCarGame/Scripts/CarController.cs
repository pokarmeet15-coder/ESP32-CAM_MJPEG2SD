using UnityEngine;
using System.Collections;
using System.Collections.Generic;

[RequireComponent(typeof(Rigidbody))]
public class CarController : MonoBehaviour
{
    [System.Serializable]
    public struct Wheel
    {
        public WheelCollider collider;
        public Transform mesh;
        public bool isLeft;
        public bool isFront;
    }

    [Header("Wheel Configurations")]
    public List<Wheel> wheels;

    [Header("Engine & Transmission")]
    [Tooltip("Maximum torque applied to driving wheels (N m).")]
    public float maxMotorTorque = 1200f;
    [Tooltip("Maximum braking force applied to wheels (N).")]
    public float maxBrakeTorque = 3000f;
    [Tooltip("Maximum handbrake force applied to rear wheels (N).")]
    public float handbrakeTorque = 5000f;
    [Tooltip("Top speed of the car in km/h.")]
    public float maxSpeedKmH = 280f;
    [Tooltip("Deceleration when no input is given.")]
    public float decelerationTorque = 50f;

    [Header("Steering")]
    [Tooltip("Steering angle at low speed.")]
    public float maxSteerAngle = 35f;
    [Tooltip("Steering angle at high speed (to prevent spinning out).")]
    public float highSpeedSteerAngle = 12f;
    [Tooltip("Speed at which steering angle transitions to minimum (km/h).")]
    public float steerAngleSpeedThreshold = 150f;
    [Tooltip("Steering responsiveness speed.")]
    public float steerSpeed = 8f;

    [Header("Suspension & Stability")]
    [Tooltip("Custom center of mass offset to improve stability and weight distribution.")]
    public Vector3 centerOfMassOffset = new Vector3(0, -0.5f, 0.1f);
    [Tooltip("Downforce factor proportional to speed squared (increases high-speed grip).")]
    public float downforceFactor = 50f;
    [Tooltip("Anti-roll bar stiffness to prevent flipping in sharp turns.")]
    public float antiRollStiffness = 5000f;

    [Header("Gears (Simple Transmission)")]
    public float[] gearRatios = { 3.6f, 2.5f, 1.8f, 1.3f, 1.0f, 0.8f };
    public float reverseRatio = 2.9f;
    public float finalDriveRatio = 3.42f;
    public float maxRPM = 7500f;
    public float idleRPM = 900f;
    public float shiftUpRPM = 6800f;
    public float shiftDownRPM = 2500f;

    [Header("Audio (Optional but recommended)")]
    public AudioSource engineAudioSource;
    public float minPitch = 0.8f;
    public float maxPitch = 2.5f;

    // Inputs
    [HideInInspector] public float throttleInput;
    [HideInInspector] public float steerInput;
    [HideInInspector] public float brakeInput;
    [HideInInspector] public bool handbrakeInput;

    // State Variables
    public float CurrentSpeedKmH { get; private set; }
    public int CurrentGear { get; private set; } = 1; // 1 to gears length, 0 for Neutral, -1 for Reverse
    public float EngineRPM { get; private set; }

    private Rigidbody rb;
    private float targetSteerAngle;
    private float currentSteerAngle;

    void Awake()
    {
        rb = GetComponent<Rigidbody>();
        rb.centerOfMass = centerOfMassOffset;
    }

    void Update()
    {
        // Visual wheel updates must run on Update for smooth frame rate rendering
        UpdateWheelMeshes();
        // Handle engine sound updates
        UpdateEngineSound();
    }

    void FixedUpdate()
    {
        // Physics calculations should run in FixedUpdate
        CurrentSpeedKmH = rb.velocity.magnitude * 3.6f;

        CalculateEngineRPMAndGears();
        HandleSteering();
        HandleMotor();
        HandleBrakes();
        ApplyDownforce();
        ApplyAntiRollBar();
    }

    private void HandleSteering()
    {
        // Calculate dynamic steering angle based on current speed
        float speedFactor = Mathf.Clamp01(CurrentSpeedKmH / steerAngleSpeedThreshold);
        float currentMaxSteer = Mathf.Lerp(maxSteerAngle, highSpeedSteerAngle, speedFactor);

        targetSteerAngle = steerInput * currentMaxSteer;
        currentSteerAngle = Mathf.MoveTowards(currentSteerAngle, targetSteerAngle, steerSpeed * Time.fixedDeltaTime * 10f);

        foreach (var wheel in wheels)
        {
            if (wheel.isFront)
            {
                wheel.collider.steerAngle = currentSteerAngle;
            }
        }
    }

    private void HandleMotor()
    {
        // Speed Limiter
        if (CurrentSpeedKmH >= maxSpeedKmH && throttleInput > 0)
        {
            throttleInput = 0;
        }

        float torque = 0f;
        if (throttleInput != 0)
        {
            float gearRatioVal = (CurrentGear > 0) ? gearRatios[CurrentGear - 1] : (CurrentGear < 0 ? reverseRatio : 0f);
            float torqueCurveFactor = Mathf.Clamp01(1f - (EngineRPM / maxRPM)); // Engine torque falls off near max RPM
            torque = throttleInput * maxMotorTorque * gearRatioVal * finalDriveRatio * torqueCurveFactor;
        }

        foreach (var wheel in wheels)
        {
            // Apply drive torque. We support Rear Wheel Drive (RWD) by default, or optionally AWD.
            // Let's implement RWD for sportiness, but AWD can be easily toggled.
            // If the wheel is rear (not front), apply torque.
            if (!wheel.isFront)
            {
                if (throttleInput != 0)
                {
                    wheel.collider.motorTorque = torque / 2f; // Split torque between two driving wheels
                    wheel.collider.brakeTorque = 0f;
                }
                else
                {
                    wheel.collider.motorTorque = 0f;
                    // Passive deceleration torque
                    wheel.collider.brakeTorque = decelerationTorque;
                }
            }
        }
    }

    private void HandleBrakes()
    {
        foreach (var wheel in wheels)
        {
            float activeBrake = 0f;

            if (brakeInput > 0)
            {
                // Normal brakes applied to all 4 wheels
                activeBrake = brakeInput * maxBrakeTorque;
            }

            if (handbrakeInput && !wheel.isFront)
            {
                // Handbrake applied only to rear wheels
                activeBrake = Mathf.Max(activeBrake, handbrakeTorque);
            }

            // Apply active brakes
            if (activeBrake > 0)
            {
                wheel.collider.brakeTorque = activeBrake;
                wheel.collider.motorTorque = 0f;
            }
            else if (throttleInput != 0)
            {
                // Clear brake torque if accelerating
                wheel.collider.brakeTorque = 0f;
            }
        }
    }

    private void ApplyDownforce()
    {
        // Downforce increases as the square of the speed (realistic aerodynamics)
        // Helps with high speed cornering stability
        float speedMS = rb.velocity.magnitude;
        float force = downforceFactor * speedMS * speedMS;
        rb.AddForce(-transform.up * force);
    }

    private void ApplyAntiRollBar()
    {
        // Anti-roll bar prevents excessive lateral chassis rolling during turns by transfering force
        WheelCollider wlF = null, wrF = null, wlL = null, wrL = null;

        foreach (var wheel in wheels)
        {
            if (wheel.isFront)
            {
                if (wheel.isLeft) wlF = wheel.collider;
                else wrF = wheel.collider;
            }
            else
            {
                if (wheel.isLeft) wlL = wheel.collider;
                else wrL = wheel.collider;
            }
        }

        ApplyAntiRollBarAxle(wlF, wrF);
        ApplyAntiRollBarAxle(wlL, wrL);
    }

    private void ApplyAntiRollBarAxle(WheelCollider leftCol, WheelCollider rightCol)
    {
        if (leftCol == null || rightCol == null) return;

        WheelHit hit;
        float travelL = 1.0f;
        float travelR = 1.0f;

        bool groundedL = leftCol.GetGroundHit(out hit);
        if (groundedL)
        {
            travelL = (-leftCol.transform.InverseTransformPoint(hit.point).y - leftCol.radius) / leftCol.suspensionDistance;
        }

        bool groundedR = rightCol.GetGroundHit(out hit);
        if (groundedR)
        {
            travelR = (-rightCol.transform.InverseTransformPoint(hit.point).y - rightCol.radius) / rightCol.suspensionDistance;
        }

        float antiRollForce = (travelL - travelR) * antiRollStiffness;

        if (groundedL)
            rb.AddForceAtPosition(leftCol.transform.up * -antiRollForce, leftCol.transform.position);
        if (groundedR)
            rb.AddForceAtPosition(rightCol.transform.up * antiRollForce, rightCol.transform.position);
    }

    private void CalculateEngineRPMAndGears()
    {
        // Simple automatic transmission logic
        if (CurrentGear > 0) // Forward gears
        {
            float averageRearWheelRPM = 0f;
            int rearCount = 0;
            foreach (var wheel in wheels)
            {
                if (!wheel.isFront)
                {
                    averageRearWheelRPM += wheel.collider.rpm;
                    rearCount++;
                }
            }
            if (rearCount > 0) averageRearWheelRPM /= rearCount;

            // Simple RPM math based on wheel RPM and gear ratios
            EngineRPM = Mathf.Abs(averageRearWheelRPM) * gearRatios[CurrentGear - 1] * finalDriveRatio;
            EngineRPM = Mathf.Clamp(EngineRPM, idleRPM, maxRPM);

            // Shifting Logic
            if (EngineRPM > shiftUpRPM && CurrentGear < gearRatios.Length)
            {
                CurrentGear++;
            }
            else if (EngineRPM < shiftDownRPM && CurrentGear > 1)
            {
                CurrentGear--;
            }
        }
        else if (CurrentGear < 0) // Reverse gear
        {
            float averageRearWheelRPM = 0f;
            int rearCount = 0;
            foreach (var wheel in wheels)
            {
                if (!wheel.isFront)
                {
                    averageRearWheelRPM += wheel.collider.rpm;
                    rearCount++;
                }
            }
            if (rearCount > 0) averageRearWheelRPM /= rearCount;

            EngineRPM = Mathf.Abs(averageRearWheelRPM) * reverseRatio * finalDriveRatio;
            EngineRPM = Mathf.Clamp(EngineRPM, idleRPM, maxRPM);
        }
        else // Neutral
        {
            EngineRPM = Mathf.MoveTowards(EngineRPM, throttleInput > 0 ? maxRPM * throttleInput : idleRPM, 2000f * Time.fixedDeltaTime);
        }

        // Automatic shift to Reverse when stationary and holding brake
        if (CurrentSpeedKmH < 2f && brakeInput > 0.5f && CurrentGear >= 0)
        {
            CurrentGear = -1; // Switch to reverse
        }
        else if (CurrentSpeedKmH < 2f && throttleInput > 0.5f && CurrentGear < 0)
        {
            CurrentGear = 1; // Switch to forward
        }
    }

    private void UpdateWheelMeshes()
    {
        foreach (var wheel in wheels)
        {
            if (wheel.mesh != null && wheel.collider != null)
            {
                Vector3 pos;
                Quaternion rot;
                wheel.collider.GetWorldPose(out pos, out rot);
                wheel.mesh.position = pos;
                wheel.mesh.rotation = rot;
            }
        }
    }

    private void UpdateEngineSound()
    {
        if (engineAudioSource != null)
        {
            float rpmRatio = (EngineRPM - idleRPM) / (maxRPM - idleRPM);
            engineAudioSource.pitch = Mathf.Lerp(minPitch, maxPitch, rpmRatio);
            engineAudioSource.volume = Mathf.Lerp(0.3f, 1.0f, throttleInput);
        }
    }
}
