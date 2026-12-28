using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dashop.Api.Stations;

// A station as it is stored in stations.json. It counts as released for as long as ReleasedUntil is in the future.
public record Station(
    Guid Id,
    string Mac,
    string Ip,
    string? SwitchDetails,
    string OperatingSystem,
    string Faculty,
    string BlockType,
    DateTime? ReleasedUntil);

// A station as the API returns it. It has the seconds that are left and not the end time,
// so it doesn't matter if the clock of the browser is wrong.
public record StationView(
    Guid Id,
    string Mac,
    string Ip,
    string? SwitchDetails,
    string OperatingSystem,
    string Faculty,
    string BlockType,
    int? SecondsLeft)
{
    public static StationView From(Station station, DateTime now)
    {
        // Rounded up. Otherwise the countdown in the browser would end before the station is blocked again.
        int? secondsLeft = station.ReleasedUntil > now
            ? (int)Math.Ceiling((station.ReleasedUntil.Value - now).TotalSeconds)
            : null;

        return new StationView(
            station.Id,
            station.Mac,
            station.Ip,
            station.SwitchDetails,
            station.OperatingSystem,
            station.Faculty,
            station.BlockType,
            secondsLeft);
    }
}

// The two lists on the Stations page.
[JsonConverter(typeof(JsonStringEnumConverter<StationList>))]
public enum StationList
{
    Blocked,
    Released
}

public record ReleaseRequest(
    [Required, MinLength(1)] List<Guid> StationIds,
    [AllowedValues(1, 10)] int Hours);

public record ReleaseResult(int Released);
