namespace Dashop.Api.Stations;

// 30 made-up stations for the first start. In a real system, a network security product finds them.
public static class SampleStations
{
    private static readonly string[] Systems = ["Windows machine", "CounterACT Device"];
    private static readonly string[] Faculties = ["New Device", "Fingerprint Failure", "Dot1X Auth Failed"];
    private static readonly string[] BlockTypes = ["acl", "Port Block"];

    // The first stations start out released, for this many minutes. So the second list isn't empty,
    // and one station soon comes back by itself.
    private static readonly int[] ReleasedMinutes = [2, 45, 180, 590];

    public static List<Station> Create()
    {
        // With a fixed start number, "random" gives the same stations every time.
        var random = new Random(2026);
        var stations = new List<Station>();

        for (var i = 0; i < 30; i++)
        {
            var mac = new byte[6];
            random.NextBytes(mac);
            var network = $"10.20.{random.Next(1, 5)}";

            stations.Add(new Station(
                Guid.NewGuid(),
                Convert.ToHexStringLower(mac),
                $"{network}.{random.Next(10, 250)}",
                // For some stations, the switch is unknown.
                i % 5 == 0 ? null : $"Gi/1/0/{random.Next(1, 49)}:{network}.1",
                Systems[random.Next(Systems.Length)],
                Faculties[random.Next(Faculties.Length)],
                BlockTypes[random.Next(BlockTypes.Length)],
                i < ReleasedMinutes.Length ? DateTime.UtcNow.AddMinutes(ReleasedMinutes[i]) : null));
        }

        return stations;
    }
}
