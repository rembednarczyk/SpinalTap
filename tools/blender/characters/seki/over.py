"""Paint laid on a part's own picture by the place on the body (ADR-0132 E8s): every texel knows which point of the figure it colours."""
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

import raster

GROWN = 6


class Canvas:
    """A part's picture as numbers; `p`, `n`: place and normal under every painted texel, `triangle`: whose it is, `on`: which texels the part uses."""

    def __init__(self, part, size=None):
        image = part.image if size is None else part.image.resize((size, size), Image.LANCZOS)
        self.part, self.a = part, np.asarray(image.convert('RGBA')).astype(float)
        h, w = self.a.shape[:2]
        uv = part.uv % 1
        flat = np.stack([-(uv[:, 0] - .5) * w / h, .5 - uv[:, 1], np.zeros(len(uv))], 1)
        front, share = raster.shot(flat, part.t, 0, (0, 0, 0), .5, (w, h))
        self.on = front >= 0
        self.triangle = front[self.on]
        k, s = part.t[self.triangle], share[self.on]
        self.p, self.n = (np.einsum('nk,nkc->nc', s, v[k]) for v in (part.p, part.n))
        self.row, self.col = np.nonzero(self.on)

    @property
    def colour(self):
        return self.a[self.row, self.col, :3]

    def lay(self, where, colour, share=1.0):
        """`where`: which of the used texels; `colour`: one or one each."""
        r, c = self.row[where], self.col[where]
        self.a[r, c, :3] = self.a[r, c, :3] * (1 - share) + np.asarray(colour, float) * share

    def done(self):
        """The picture with every island grown a little, so no neighbour shines through at a distance."""
        far, (r, c) = distance_transform_edt(~self.on, return_indices=True)
        near = (far > 0) & (far <= GROWN)
        self.a[near] = self.a[r[near], c[near]]
        self.part.image = Image.fromarray(self.a.clip(0, 255).round().astype(np.uint8), 'RGBA')
