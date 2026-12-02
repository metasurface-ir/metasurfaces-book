# Chapter 4 Metasurfaces Workshop

Use the Floquet Explorer to find which diffraction channels are open. Then build an optical array with a prescribed phase progression and test when a second beam appears.

(diffraction-explorer)=
## 4.1 Floquet Explorer

:::{iframe} ../interactives/chapter04-floquet.html
:width: 100%
:title: Floquet Explorer
:::

The diffraction tabs connect the light interval and light circle to the propagation conditions in [Sections 4.3](floquet-section-03.md) and [4.5](floquet-section-05.md).

(optical-array)=
## 4.2 Optical phased array

Set the beam’s target angle and independently move the observation probe. The upper plot shows how much power the array sends in each direction. The ruler below it tracks the possible orders, and the phasor plot shows how the individual emitters add up at the probe.

:::{iframe} ../interactives/chapter04-optical-array.html
:width: 100%
:title: Optical array phase-matching experiment
:::

Start with the $0.80\,\mu\mathrm m$ period and $1.55\,\mu\mathrm m$ vacuum wavelength used in the Floquet Explorer. Place $N$ equal emitters in air at positions $x_j=jd$. Measure the target angle $\theta_0$ and probe angle $\theta$ from the array normal, and put $u_0=\sin\theta_0$ and $u=\sin\theta$. The excitation of emitter $j$ is proportional to $e^{-ij\Delta\Phi}$, where $\Delta\Phi=k_0d\,u_0$. The path-length difference from emitter $j$ to the probe contributes $e^{ik_0jdu}$. Together these give the adjacent-emitter phase step $q=k_0d(u-u_0)$.

$$
\begin{aligned}
S(u)&=\frac{1}{N}\sum_{j=0}^{N-1} e^{ijq},\qquad
P(u)=|S(u)|^2,\\
u_m&=u_0+m\frac{\lambda_0}{d},
& |u_m|&<1\quad\text{for an open order}.
\end{aligned}
$$

At a phase-matched direction, $q$ is a multiple of $2\pi$. All phasors then point along the positive real axis, so $P=1$. An order is open for $|u_m|<1$. At $|u_m|=1$ the beam points along the array plane. The half-power width measures the angle between the two $P=1/2$ points around the target. This scalar far-field model assumes equal emitter amplitudes and omits the element radiation pattern, polarization, and mutual coupling.

:::{dropdown} Predict when a new beam will appear
Hold the target at $24^\circ$ and raise the pitch from $0.80$ to $1.20\,\mu\mathrm m$. Which order enters the shaded interval first? Move the probe to that order and compare its phasor sum with the sum at the target.

The $m=-1$ order reaches the grazing limit at $d=\lambda_0/(1+\sin24^\circ)\approx1.102\,\mu\mathrm m$. Above that pitch it becomes a second beam. At both phase-matched directions, the phasors line up and their normalized sum is one.
:::

:::{dropdown} Find the first cancellation
Return to $d=0.80\,\mu\mathrm m$, choose **Probe the first null**, and trace the sum. Double the emitter count from 9 to 18 and locate the first null again.

At the first null, the phasors turn by $2\pi/N$ from one emitter to the next and form a closed polygon. Doubling $N$ halves the null’s separation from the target in $u$, without changing the order positions on the ruler.
:::
