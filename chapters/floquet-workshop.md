# Chapter 4 Metasurfaces Workshop

Use the Floquet Explorer to find which diffraction channels are open. Then watch the wavefronts of a finite array and see how steering changes its beam and grating lobes.

(diffraction-explorer)=
## 4.1 Floquet Explorer

:::{iframe} ../interactives/chapter04-floquet.html
:width: 100%
:title: Floquet Explorer
:::

The diffraction tabs connect the light interval and light circle to the propagation conditions in [Sections 4.3](floquet-section-03.md) and [4.5](floquet-section-05.md).

(optical-array)=
## 4.2 Optical phased array at 1550 nm

Start with the animated array. The near-field panel shows the instantaneous wavefronts and the phase of each emitter. The far-field panel shows the main beam and the grating lobes. Use **Periodic reflection** to add an incoming plane wave and observe the reflected orders.

:::{iframe} ../interactives/chapter04-optical-array.html
:width: 100%
:title: Optical phased array and periodic reflection
:::

### How to read the array

Adjacent emitters are separated by $d$ and driven with a phase lag $\Delta\Phi$. Their waves reinforce in any direction where the path phase compensates for that lag modulo $2\pi$. For observation angle $\theta$ measured from the normal, the relative power of $N$ equal emitters in air is

$$
\begin{aligned}
q &= k_0d\sin\theta-\Delta\Phi,\\
P(\theta) &= \left|\frac{1}{N}\sum_{n=0}^{N-1}e^{inq}\right|^2,\\
\sin\theta_m &= \frac{\Delta\Phi+2\pi m}{k_0d}.
\end{aligned}
$$

The main beam has $m=0$. Each additional order with $|\sin\theta_m|<1$ gives a grating lobe. The width readout uses $\mathrm{HPBW}\approx 0.886\lambda_0/(Nd\cos\theta_0)$ in radians. A larger aperture narrows the beam, and steering far from the normal broadens it. This estimate works best for large arrays away from grazing.

A chip distributes light from a splitter tree to separate phase shifters and grating emitters. Closely packed silicon waveguides can couple to each other. Alternating their widths, making the spacing nonuniform, or limiting the steering range can reduce the problem. The angular plot uses identical emitters and omits the element pattern. In a grating-emitter array, tuning the wavelength can steer along the orthogonal axis.

:::{figure} ../assets/chapter-04/open-photonics-array.svg
:label: open-photonics-apa
:alt: An eight-channel optical phased array with a splitter tree and phase shifters, and a comparison of angular power patterns for two emitter pitches.

**Open-Photonics Figure 41.2.** An eight-channel chip layout and the angular response for two pitches at a fixed steering angle. Figure by the Open-Photonics authors, reproduced from [Chapter 41](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/part-10/ch41/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
:::

(periodic-reflection)=
### See periodic reflection

Select **Periodic reflection**, set $d=0.75\,\mu\mathrm m$ and $\Delta\Phi=0^\circ$, then change the incidence angle. The incoming wave is drawn with an arrow toward the surface. The main reflected direction follows the specular angle. Increase the phase step or pitch to see where additional reflected orders can appear. The cell excitation includes the local phase of the incident plane wave, so

$$
\sin\theta_m = \sin\theta_i + \frac{\Delta\Phi+2\pi m}{k_0d}.
$$

The field view adds the incoming plane wave and the scalar waves from the cells. This model shows phase matching, interference and beam directions. The far-field chart is normalized to the array factor, so its vertical scale gives relative power within the scattered pattern.

The optical-array activity follows the demonstrations and teaching sequence of [Open-Photonics, Section 41.2](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/part-10/ch41/#412lidar-and-optical-phased-arrays), adapted for this book. Periodic reflection is an additional Chapter 4 example.
