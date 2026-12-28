using System.Text.Json;

namespace Dashop.Api.Storage;

// One JSON file that holds a list. There is one instance per file.
public class JsonFile<T>
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerOptions.Web) { WriteIndented = true };

    private readonly string path;
    private readonly SemaphoreSlim oneAtATime = new(1, 1);
    private List<T> items;

    private JsonFile(string path, List<T> items)
    {
        this.path = path;
        this.items = items;
    }

    public IReadOnlyList<T> Items => items;

    // Reads the file, or creates it with the first items if it doesn't exist.
    public static async Task<JsonFile<T>> OpenAsync(string path, Func<List<T>> firstItems)
    {
        if (File.Exists(path))
        {
            var json = await File.ReadAllTextAsync(path);
            var saved = JsonSerializer.Deserialize<List<T>>(json, Options);
            return new JsonFile<T>(path, saved ?? throw new InvalidDataException($"{path} holds no list"));
        }

        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var file = new JsonFile<T>(path, firstItems());
        await file.SaveAsync(file.items);
        return file;
    }

    // Changes a copy of the list. If the change or the save fails, the real list stays as it was.
    // Returns what the change itself returns, such as a number of items.
    public async Task<TResult> ChangeAsync<TResult>(Func<List<T>, TResult> change)
    {
        await oneAtATime.WaitAsync();
        try
        {
            var copy = items.ToList();
            var result = change(copy);
            await SaveAsync(copy);
            items = copy;
            return result;
        }
        finally
        {
            oneAtATime.Release();
        }
    }

    // Writes next to the real file and then swaps, so a crash can't leave half a file.
    private async Task SaveAsync(List<T> list)
    {
        var temporary = path + ".tmp";
        await File.WriteAllTextAsync(temporary, JsonSerializer.Serialize(list, Options));
        File.Move(temporary, path, overwrite: true);
    }
}
