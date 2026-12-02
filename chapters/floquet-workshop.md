# Chapter 4 Metasurfaces Workshop

Use the Floquet Explorer to find which diffraction channels can carry energy away from a periodic surface. Then steer an optical phased array and see how a finite aperture turns phase-matched directions into beams.

(diffraction-explorer)=
## 4.1 Floquet Explorer

:::{iframe} ../interactives/chapter04-floquet.html
:width: 100%
:title: Floquet Explorer
:::

The diffraction tabs connect the light interval and light circle to the propagation conditions in [Sections 4.3](floquet-section-03.md) and [4.5](floquet-section-05.md).

(optical-array)=
## 4.2 Optical phased array

:::{iframe} ../interactives/chapter04-optical-array.html
:width: 100%
:title: Optical phased array
:::

The array has $N$ equally spaced emitters in air at $\lambda_0=1.55\,\mu\mathrm m$. Each emitter lags its neighbor by an additional phase $\Delta\Phi$. When the path difference toward angle $\theta$ compensates for that lag modulo $2\pi$, the fields add coherently. The normalized array factor for $q=k_0d\sin\theta-\Delta\Phi$ is

$$
P(\theta) = \left|\frac{1}{N}\sum_{n=0}^{N-1}e^{inq}\right|^2,\qquad
\sin\theta_m=\frac{\Delta\Phi+2\pi m}{k_0d}.
$$

Angles are measured from the array normal. The beamwidth is the full angular width of the $m=0$ peak at half power. The field animation uses an illustrative scalar sum, while the power plot uses the finite array factor. Both models leave out element radiation patterns, polarization, and mutual coupling.

:::{dropdown} Try it and check your prediction
Start with the 16-emitter preset. Reduce the pitch from $2.00$ to $0.75\,\mu\mathrm m$ at the same phase lag. Which peaks disappear? Then double the number of emitters at the smaller pitch. Which part of the plot changes?

The smaller pitch moves the $m=\pm1$ directions outside the visible interval $-1\leq\sin\theta\leq1$. Doubling $N$ narrows the main beam without moving its center. The grating-lobe directions follow the same phase-matching idea as the open orders in the first activity.
:::

Inspired by [Open-Photonics, Chapter 41](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/part-10/ch41/). The plots and implementation were developed for this book.
