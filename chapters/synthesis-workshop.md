# Chapter 5 Metasurfaces Workshop

Design a reflected wave, choose a realizable unit cell, and test the trade-offs before accepting the design.

(synthesis-goal)=
## 5.1 From a wave goal to a design

A normally incident wave must reflect at $45^\circ$. Start with the desired outgoing field, find the surface response that produces it, then use a unit-cell library to select a geometry. Before trusting the array, check power, neighboring cells, and unwanted diffraction orders. [Section 5.1](synthesis-section-01.md)

:::{dropdown} Check your reasoning
With geometry and illumination given, predicting the response is a forward problem. With the outgoing wave specified, choosing the geometry is an inverse problem. Several geometries may meet the same phase target, so compare their amplitudes and sensitivity as well.
:::

(synthesis-phase)=
## 5.2 Steering, focusing, and vortex phase

For the book's phasor convention, the lag $\Phi$ enters the field ratio as $E_{\rm out}/E_{\rm inc}=|E_{\rm out}/E_{\rm inc}|e^{-i\Phi}$. Compare a linear lag, a reflected focus, and an azimuthal lag.

$$
\Phi_{\rm steer}=k_0x(\sin\theta_{\rm out}-\sin\theta_{\rm in}),\qquad
\Phi_{\rm focus}=k_0(F-\sqrt{x^2+y^2+F^2}),\qquad
\Phi_{\rm vortex}=\ell\operatorname{atan2}(y,x).
$$

For steering, double the pitch while keeping the angles fixed. The tool uses a wavelength of 30 mm. Observe the change in the lag between neighboring cells. The map shows phase lag, and the vortex center has undefined phase. [Section 5.2](synthesis-section-02.md)

:::{iframe} ../interactives/synthesis-workshop.html?activity=phase
:title: Phase-lag profiles
:width: 100%
:::

(synthesis-sheet)=
## 5.3 Field jumps and grounded surface impedance

A field jump is the value just above the sheet minus the value just below it. An illustrative pair of $E_t^+=1.2$ and $E_t^-=0.2$ gives $\Delta E_t=1$ and $E_{\rm av,t}=0.7$. For a grounded scalar load at normal incidence, switch to the one-channel reflection model below.

$$
\Gamma=|\Gamma|e^{i\arg\Gamma},\qquad
Z_s=\eta_0\frac{1+\Gamma}{1-\Gamma},\qquad R=|\Gamma|^2.
$$

Try $\Gamma=i$, $0.5$, and $1.5$. Relate the sign of the resistance to passivity in this model. [Section 5.3](synthesis-section-03.md)

:::{iframe} ../interactives/synthesis-workshop.html?activity=sheet
:title: Grounded impedance and power
:width: 100%
:::

(synthesis-library)=
## 5.4 From a phase target to patch geometry

A reflective cell contains a patterned metal patch on a dielectric slab with a ground plane. The table retains the supplied teaching example's eight patch lengths and phase samples. Here the displayed values are lags $\Phi$, so the signed reflection argument is $-\Phi$. Select a target near $360^\circ$ and compare the closest choice with eight and four states.

:::{iframe} ../interactives/synthesis-workshop.html?activity=library
:title: Patch calibration and phase quantization
:width: 100%
:::

This discrete library illustrates the selection rule. To validate a design, check the response with its actual neighbors and throughout the operating band. [Section 5.4](synthesis-section-04.md)

(synthesis-power)=
## 5.5 Amplitude and power balance

In the grounded model, compare $|\Gamma|=0.5$ and $|\Gamma|=0.8$ at the same phase. How much power is reflected in each case? What must a model with transmission or extra diffraction channels account for? [Section 5.5](synthesis-section-05.md)

:::{dropdown} Check your reasoning
Reflected power fractions are $0.25$ and $0.64$. In the grounded single-channel model the remaining fractions are $0.75$ and $0.36$. In a multi-channel model, add the normal power flux of every propagating channel before inferring absorption.
:::

(synthesis-pb)=
## 5.6 Polarization conversion and geometric phase

Use the circular basis of Section 5.6. Rotate the cell through $\theta$, then change the retardance $\delta$ between its axes. With equal axis magnitudes $a$, compare the signed geometric argument with the converted power.

$$
\Phi_{\rm PB}=-2\sigma\theta,\qquad
P_{\rm cross}=a^2\sin^2(\delta/2),\qquad
P_{\rm co}=a^2\cos^2(\delta/2).
$$

The phase of a zero-amplitude component is undefined. [Section 5.6](synthesis-section-06.md)

:::{iframe} ../interactives/synthesis-workshop.html?activity=pb
:title: Rotation and polarization conversion
:width: 100%
:::

(synthesis-cost)=
## 5.7 Choose a design with competing objectives

The candidates use the supplied workshop's synthetic amplitudes and phase samples, expressed here as lags. Compare a phase-focused choice with an amplitude-focused choice. The phase error is wrapped to the shortest signed separation on the circle. [Section 5.7](synthesis-section-07.md)

$$
J=(a-a_*)^2+w\left(\frac{\Delta\Phi_{\rm circ}}{180^\circ}\right)^2.
$$

:::{iframe} ../interactives/synthesis-workshop.html?activity=cost
:title: Weighted design ranking
:width: 100%
:::

A winning candidate minimizes this particular cost on this small set. For independent verification, continue to the [computational lab](../labs/05-synthesis-lab.md).
