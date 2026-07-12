# TransitOps Demo Script

1. Login as the Fleet Manager
   - Enter the demo Fleet Manager credentials and sign in.
   - Show the dashboard KPIs at baseline so judges see the fleet, driver, and utilization totals.
   - Callout: demonstrates user authentication and dashboard visibility for a Fleet Manager.

2. Register vehicle `Van-05` with capacity 500kg
   - Go to the Vehicles page and add a new vehicle.
   - Enter registration `Van-05`, type `Van`, max load capacity `500`, and save.
   - Show the new vehicle appear in the Vehicles table with status `Available`.
   - Callout: demonstrates fleet registration and available vehicle tracking.

3. Register driver `Alex`
   - Switch to the Drivers page and add a new driver.
   - Enter Alex’s name, license number, category, expiry date, and save.
   - Show Alex appear in the Drivers table with status `Available`.
   - Callout: demonstrates driver onboarding and valid license capture.

4. Create a trip with cargo 450kg
   - Open the Trips page and create a new trip using `Van-05` and driver `Alex`.
   - Set cargo weight to `450` and planned distance to `85`.
   - Show the new trip appear in Draft status.
   - Callout: demonstrates trip creation respecting vehicle capacity.

5. Dispatch the trip
   - Dispatch the draft trip.
   - Show the trip status change to `Dispatched`.
   - Callout: demonstrates dispatch workflow and trip lifecycle transition.

6. Show vehicle/driver flip to On Trip
   - Refresh Vehicles and Drivers pages.
   - Show `Van-05` switch to `On Trip` and `Alex` switch to `On Trip`.
   - Callout: demonstrates real-time resource allocation and status enforcement.

7. Attempt a second trip with the same vehicle
   - Create or simulate a second trip request using `Van-05` while it is On Trip.
   - Show the system blocks it or prevents dispatch because the vehicle is already in use.
   - Callout: demonstrates conflict prevention for busy assets.

8. Complete the trip
   - On the Trips page, complete the dispatched trip.
   - Enter actual odometer and fuel consumed values.
   - Show the trip status update to `Completed`.
   - Callout: demonstrates completion workflow and trip metrics capture.

9. Show both vehicle and driver return to Available
   - Refresh Vehicles and Drivers pages again.
   - Show `Van-05` and `Alex` now show `Available`.
   - Callout: demonstrates automatic resource release after trip completion.

10. Create maintenance log on `Van-05`
   - On the Maintenance page, open a new maintenance log for `Van-05`.
   - Enter a description and cost, then save.
   - Show `Van-05` status become `In Shop`.
   - Callout: demonstrates maintenance tracking and shop status enforcement.

11. Close maintenance
   - Close the active maintenance log.
   - Show `Van-05` return to `Available`.
   - Callout: demonstrates maintenance completion and vehicle return to service.

12. Open Reports
   - Go to the Reports page.
   - Show the Fuel Efficiency and Operational Cost sections populated with the trip and cost data.
   - Callout: demonstrates real data reporting built from operational events.

13. Download CSV export
   - Click the export link for vehicles.
   - Open the downloaded CSV and show the header row and vehicle data.
   - Callout: demonstrates export capability and usable CSV output for judges.
