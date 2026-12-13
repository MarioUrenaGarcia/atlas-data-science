---
id: raices-del-polinomio-caracteristico-y-circulo-unitario
titulo: Raíces del polinomio característico y círculo unitario
titulo_en: Characteristic polynomial roots and the unit circle
alias:
  - raíces unitarias
  - círculo unitario
  - polinomio característico AR
modulo: 11
submodulo: '11.3'
orden: 5
nivel: intermedio
prerrequisitos:
  - modelo-autorregresivo-ar-p
etiquetas:
  - raíces
  - estacionariedad
  - números complejos
  - oscilaciones
resumen: >
  Las raíces del polinomio autorregresivo deciden si un AR es estacionario (todas fuera del círculo unitario), si tiene una
  raíz unitaria (sobre el círculo) y si oscila (raíces complejas). Su módulo fija qué tan rápido se olvidan los choques.
formula: '\phi(z) = 1 - \phi_1 z - \cdots - \phi_p z^p = 0,\qquad |z_i| > 1'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: raices
    ar: [0.5, 0.3]
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Un AR(1) es fácil de juzgar: si $|\phi| < 1$, los choques se desvanecen; si $\phi = 1$, se acumulan para siempre. Con dos o más rezagos ya no basta con mirar cada coeficiente. La respuesta está en las raíces del polinomio que forman los coeficientes. Cada raíz $z_i$ aporta a la respuesta ante un choque un término que se comporta como $(1/z_i)^h$: si la raíz está fuera del círculo unitario, $|1/z_i| < 1$ y ese término se apaga; si está sobre el círculo, nunca se apaga; si está dentro, explota.

Cuando las raíces son complejas, aparecen en pares conjugados y su aporte es una oscilación amortiguada: la serie sube y baja con un periodo que depende del ángulo de la raíz. Por eso los AR(2) pueden describir ciclos como los de la economía o las poblaciones animales. El dibujo de las raíces sobre el plano complejo, con el círculo de radio 1, resume de un vistazo estacionariedad, memoria y ciclos.

## Definición

:::definicion[Raíces y círculo unitario]
El **polinomio autorregresivo** de un AR(p) es $\phi(z) = 1 - \phi_1 z - \cdots - \phi_p z^p$. Sus raíces $z_1, \dots, z_p$ son los valores complejos con $\phi(z_i) = 0$. El proceso es estacionario y causal si y solo si

$$
|z_i| > 1 \quad \text{para todo } i,
$$

es decir, si todas las raíces están fuera del círculo unitario. Una raíz con $|z_i| = 1$ es una **raíz unitaria**. Si $z = r e^{i\omega}$ es una raíz compleja, la respuesta a un choque oscila con periodo $2\pi/\omega$ y se amortigua como $r^{-h}$.
:::

:::nota[Qué significa cada símbolo]
- $\phi(z)$: polinomio autorregresivo evaluado en el complejo $z$.
- $z_i$: raíces; $|z_i|$: su módulo, la distancia al origen.
- $r$, $\omega$: módulo y ángulo de una raíz compleja.
- $h$: número de periodos después del choque.
:::

## Cómo usar la visualización

Los controles mueven $\phi_1$ y $\phi_2$ (y $\theta_1$, que aquí puede quedar en cero). El plano complejo muestra el círculo unitario y las dos raíces de $\phi(z)$; a un lado, el triángulo de estacionariedad del AR(2) con el punto $(\phi_1, \phi_2)$ y la parábola bajo la cual las raíces son complejas. Al reproducir, la respuesta a un choque, los pesos $\psi_j$, se dibuja un periodo por paso. Las lecturas dan el módulo de las raíces y, si son complejas, el periodo de la oscilación.

Experimentos sugeridos: con $\phi_1 = 1.2$ y $\phi_2 = -0.5$, ver las raíces complejas y la respuesta que oscila; acercar $\phi_2$ a $-1$ y observar cómo las raíces se acercan al círculo y las oscilaciones duran más; cruzar un lado del triángulo y ver una raíz entrar al círculo.

## Ejemplo

AR(2) con $\phi_1 = 1.2$ y $\phi_2 = -0.5$: $\phi(z) = 1 - 1.2z + 0.5z^2$.

1. Raíces: $z = \dfrac{1.2 \pm \sqrt{1.44 - 2}}{1} = 1.2 \pm 0.748i$.
2. Módulo: $|z| = \sqrt{1.44 + 0.56} = \sqrt{2} = 1.414 > 1$; es estacionario.
3. Ángulo: $\omega = \arctan(0.748/1.2) = 0.557$ radianes; periodo de las oscilaciones $2\pi/0.557 = 11.3$ periodos.
4. Amortiguamiento: cada periodo la oscilación se multiplica por $1/1.414 = 0.707$.

:::figura[El AR(2) del ejemplo con φ₁ = 1.2 y φ₂ = -0.5: raíces 1.2 ± 0.748i de módulo 1.414 y una respuesta que oscila con periodo 11.3.]{componente="ARMAGenerator"}
```yaml
modo: raices
ar: [1.2, -0.5]
```
:::

## Propiedades

- **Triángulo del AR(2).** Estacionario si $\phi_1 + \phi_2 < 1$, $\phi_2 - \phi_1 < 1$ y $|\phi_2| < 1$; las raíces son complejas si $\phi_1^2 + 4\phi_2 < 0$.
- **Raíz unitaria y diferenciación.** Si $z = 1$ es raíz, $\phi(B) = (1 - B)\,\phi^*(B)$: la serie es una diferencia de un AR estacionario.
- **Recíprocos.** Algunos textos usan las raíces de $z^p - \phi_1 z^{p-1} - \cdots - \phi_p$, que son los recíprocos; entonces la condición es estar dentro del círculo.

:::figura[Con φ₁ = 1.5 y φ₂ = -0.5 el polinomio es (1 - z)(1 - 0.5z): una raíz está en 1, sobre el círculo, y el punto cae en el borde del triángulo.]{componente="ARMAGenerator"}
```yaml
modo: raices
ar: [1.5, -0.5]
```
:::

:::figura[Con φ₂ = -0.9 las raíces complejas tienen módulo 1.054, muy cerca del círculo, y la respuesta oscila mucho tiempo antes de apagarse.]{componente="ARMAGenerator"}
```yaml
modo: raices
ar: [1.2, -0.9]
```
:::

## Errores comunes

- **Mezclar las dos convenciones.** Antes de aplicar "fuera" o "dentro" del círculo, hay que saber qué polinomio se usa.
- **Juzgar por los coeficientes.** $\phi_1 = 0.5$, $\phi_2 = 0.6$ tiene una raíz dentro del círculo y no es estacionario.
- **Ignorar raíces cerca del círculo.** Dan series casi no estacionarias, difíciles de distinguir de una raíz unitaria con pocos datos.

:::figura[φ₁ = 0.5 y φ₂ = 0.6 son ambos menores que 1, pero el punto queda fuera del triángulo y una raíz, 0.94, dentro del círculo: los pesos ψ crecen.]{componente="ARMAGenerator"}
```yaml
modo: raices
ar: [0.5, 0.6]
```
:::

## Conexiones

Deciden la estacionariedad del [[modelo-autorregresivo-ar-p]] y la [[invertibilidad-y-causalidad]] del [[modelo-arma]]. Usan los números complejos y explican la raíz unitaria que detecta la [[prueba-de-dickey-fuller-aumentada]] y que elimina la [[diferenciacion]].

## Formulario

:::formula[Polinomio autorregresivo]
$$
\phi(z) = 1 - \phi_1 z - \cdots - \phi_p z^p
$$

- $\phi_i$: coeficientes; $z$: variable compleja.
:::

:::formula[Condición de estacionariedad]
$$
|z_i| > 1 \quad \text{para toda raíz } z_i \text{ de } \phi(z) = 0
$$

- $|z_i|$: módulo de cada raíz.
:::

:::formula[Periodo de una oscilación]
$$
\text{periodo} = \frac{2\pi}{\omega}, \qquad z = r\,e^{i\omega}
$$

- $r$: módulo; $\omega$: ángulo de la raíz compleja.
:::
