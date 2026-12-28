using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace Dashop.Api.Stations;

// Open to both roles: everyone who is logged in can see and release stations.
[ApiController]
[Route("api/stations")]
public class StationsController(StationService stations) : ControllerBase
{
    // For example /api/stations?list=released
    [HttpGet]
    public List<StationView> GetList([BindRequired] StationList list) => stations.GetList(list);

    [HttpPost("release")]
    public async Task<ReleaseResult> Release(ReleaseRequest request) =>
        new(await stations.ReleaseAsync(request.StationIds, request.Hours));
}
