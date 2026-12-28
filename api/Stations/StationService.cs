using Dashop.Api.Messages;
using Dashop.Api.Storage;

namespace Dashop.Api.Stations;

public class StationService(JsonFile<Station> stations, MessageProducer messages)
{
    // Nothing has to move a station back to Blocked. Once its time is over, it simply no longer counts as released.
    public List<StationView> GetList(StationList list)
    {
        var now = DateTime.UtcNow;
        return stations.Items
            .Where(station => (station.ReleasedUntil > now) == (list == StationList.Released))
            .OrderBy(station => station.Mac, StringComparer.Ordinal)
            .Select(station => StationView.From(station, now))
            .ToList();
    }

    // Returns how many stations were released. Unknown ids are ignored.
    public async Task<int> ReleaseAsync(List<Guid> ids, int hours)
    {
        int count;
        try
        {
            count = await stations.ChangeAsync(list => Release(list, ids, hours));
        }
        catch
        {
            // Only tells the board. "throw" passes the same error on, so it is logged and the answer is 500.
            messages.SendSystemMessage(SystemMessageKind.Error, "Releasing stations failed");
            throw;
        }

        if (count > 0)
        {
            messages.SendSystemMessage(
                SystemMessageKind.Released, count == 1 ? "1 Station released" : $"{count} Stations released");
        }
        return count;
    }

    private static int Release(List<Station> list, List<Guid> ids, int hours)
    {
        var until = DateTime.UtcNow.AddHours(hours);
        var count = 0;
        for (var i = 0; i < list.Count; i++)
        {
            if (ids.Contains(list[i].Id))
            {
                // "with" makes a changed copy. The old station stays as it is, in case saving fails.
                list[i] = list[i] with { ReleasedUntil = until };
                count++;
            }
        }
        return count;
    }
}
