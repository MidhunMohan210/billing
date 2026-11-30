import {
  createBranch,
  listBranches,
  makeDefaultBranch,
  setBranchStatus,
  updateBranch,
} from "../services/branchService.js";

export async function index(req, res, next) {
  try {
    return res.json({
      branches: await listBranches(req.company._id, req.membership),
    });
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    return res
      .status(201)
      .json({ branch: await createBranch(req.validatedBody, req.company._id) });
  } catch (error) {
    return next(error);
  }
}

export function show(req, res) {
  return res.json({ branch: req.branch });
}

export async function update(req, res, next) {
  try {
    return res.json({ branch: await updateBranch(req.branch, req.validatedBody) });
  } catch (error) {
    return next(error);
  }
}

export async function setStatus(req, res, next) {
  try {
    const result = await setBranchStatus(
      req.branch,
      req.company._id,
      req.validatedBody.is_active,
    );
    if (result.reason === "default_branch") {
      return res
        .status(409)
        .json({
          message:
            "Make another active branch the default before deactivating this branch",
        });
    }
    if (result.reason === "last_active_branch") {
      return res
        .status(409)
        .json({ message: "A company must have at least one active branch" });
    }
    return res.json({ branch: result.branch });
  } catch (error) {
    return next(error);
  }
}

export async function setDefault(req, res, next) {
  try {
    return res.json({
      branch: await makeDefaultBranch(req.branch, req.company._id),
    });
  } catch (error) {
    return next(error);
  }
}
