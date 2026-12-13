---
id: invertibilidad-y-causalidad
titulo: Invertibilidad y causalidad
titulo_en: Invertibility and causality
alias:
  - proceso causal
  - proceso invertible
  - representación AR infinita
modulo: 11
submodulo: '11.3'
orden: 4
nivel: intermedio
prerrequisitos:
  - modelo-arma
etiquetas:
  - modelos lineales
  - identificabilidad
  - representaciones
  - raíces
resumen: >
  Un ARMA es causal si se escribe con choques presentes y pasados, e invertible si los choques se recuperan de los datos
  pasados. Ambas condiciones piden raíces fuera del círculo unitario.
formula: 'y_t = \sum_{j=0}^{\infty} \psi_j\,\varepsilon_{t-j},\qquad \varepsilon_t = \sum_{j=0}^{\infty} \pi_j\,y_{t-j}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: raices
    ar: [0.5]
    ma: [0.8]
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Un modelo de series temporales tiene dos lecturas posibles. En la primera, el dato de hoy se explica con choques: los de hoy y los de días anteriores. Si para eso hace falta usar choques futuros, el modelo no describe algo que pueda ocurrir en el tiempo real; se pide que sea **causal**, que solo use presente y pasado. En la segunda lectura, el choque de hoy se reconstruye con los datos: lo que hoy no se pudo predecir con el pasado. Si eso es posible usando solo datos pasados con pesos que se desvanecen, el modelo es **invertible**.

La invertibilidad resuelve además un problema de identificación. Un MA(1) con coeficiente 0.5 y otro con coeficiente 2, con la varianza del ruido ajustada, producen exactamente la misma ACF: con los datos no se pueden distinguir. Exigir invertibilidad elige siempre el de coeficiente menor que 1 en valor absoluto, y con eso los pronósticos y las estimaciones quedan bien definidos.

## Definición

:::definicion[Causalidad e invertibilidad]
Un ARMA $\phi(B)\,y_t = \theta(B)\,\varepsilon_t$ es **causal** si existen constantes $\psi_j$ con $\sum_j |\psi_j| < \infty$ tales que

$$
y_t = \sum_{j=0}^{\infty} \psi_j\,\varepsilon_{t-j},
$$

lo que ocurre si y solo si todas las raíces de $\phi(z) = 0$ cumplen $|z| > 1$. Es **invertible** si existen $\pi_j$ con $\sum_j |\pi_j| < \infty$ tales que

$$
\varepsilon_t = \sum_{j=0}^{\infty} \pi_j\,y_{t-j},
$$

lo que ocurre si y solo si todas las raíces de $\theta(z) = 0$ cumplen $|z| > 1$. Los pesos cumplen $\psi(z) = \theta(z)/\phi(z)$ y $\pi(z) = \phi(z)/\theta(z)$.
:::

:::nota[Qué significa cada símbolo]
- $\phi(z)$, $\theta(z)$: polinomios AR y MA evaluados en un número complejo $z$.
- $\psi_j$: efecto del choque de hace $j$ periodos sobre el valor actual.
- $\pi_j$: peso del dato de hace $j$ periodos para recuperar el choque actual.
- $|z|$: módulo de la raíz; $|z| > 1$ significa fuera del círculo unitario.
:::

## Cómo usar la visualización

El plano complejo muestra el círculo unitario, las raíces del AR (cruces) y la del MA (círculo), que se mueven con los controles $\phi_1$, $\phi_2$ y $\theta_1$; a un lado, el triángulo de estacionariedad del AR(2). Al reproducir, los pesos aparecen uno por paso: arriba los $\psi_j$, la respuesta de la serie a un choque, y abajo los $\pi_j$, que recuperan el choque a partir de los datos. Si una raíz AR entra al círculo, los $\psi_j$ crecen; si lo hace la raíz MA, crecen los $\pi_j$. Las barras se recortan en 10 para que no aplasten al resto.

Experimentos sugeridos: llevar $\theta_1$ de 0.8 a 1.2 y ver cómo los $\pi_j$ dejan de decaer; poner $\phi_1 = 0$ y comparar $\theta_1 = 0.5$ con $\theta_1 = 2$.

## Ejemplo

MA(1) con $\theta = 0.5$: $y_t = \varepsilon_t + 0.5\,\varepsilon_{t-1}$.

1. Raíz de $1 + 0.5z$: $z = -2$, fuera del círculo; es invertible.
2. Pesos $\pi$: $\varepsilon_t = y_t - 0.5\,y_{t-1} + 0.25\,y_{t-2} - 0.125\,y_{t-3} + \cdots$, que se desvanecen.
3. Con $\theta = 2$: raíz $z = -0.5$, dentro del círculo; los pesos serían $1, -2, 4, -8, \dots$, que crecen.
4. Ambos tienen $\rho(1) = \theta/(1 + \theta^2) = 0.4$: la misma ACF.

:::figura[El MA(1) del ejemplo con θ = 0.5: raíz en -2, fuera del círculo, y pesos π de 1, -0.5, 0.25 y -0.125 que se desvanecen.]{componente="ARMAGenerator"}
```yaml
modo: raices
ar: [0]
ma: [0.5]
```
:::

:::figura[Con θ = 2 la raíz -0.5 está dentro del círculo y los pesos π, 1, -2, 4, -8, crecen sin límite.]{componente="ARMAGenerator"}
```yaml
modo: raices
ar: [0]
ma: [2]
```
:::

## Propiedades

- **Todo MA finito es causal**, y todo AR finito es invertible.
- **Las raíces sobre el círculo** ($|z| = 1$) dan procesos no estacionarios (AR) o no invertibles en el límite (MA), como en la sobrediferenciación.
- **Raíces dentro del círculo** pueden reflejarse hacia afuera sin cambiar la ACF, ajustando la varianza.

## Errores comunes

- **Confundir causalidad en este sentido con causalidad entre variables.** Aquí solo significa que la representación usa choques presentes y pasados.
- **Revisar la condición sobre los coeficientes en vez de las raíces.** En órdenes mayores que 1 no basta con que cada coeficiente sea menor que 1.
- **Ignorar raíces del MA cercanas al círculo.** Indican sobrediferenciación o un modelo mal especificado.

:::figura[Una raíz MA en 1.05, con θ = -0.95, deja los pesos π casi sin decaer: es la huella típica de una serie sobrediferenciada.]{componente="ARMAGenerator"}
```yaml
modo: raices
ar: [0]
ma: [-0.95]
```
:::

## Conexiones

Son las dos condiciones del [[modelo-arma]], que se comprueban con las [[raices-del-polinomio-caracteristico-y-circulo-unitario]]. La causalidad del AR equivale a la [[estacionariedad-en-series-temporales]], y la invertibilidad del MA fija los coeficientes del [[modelo-de-promedios-moviles-ma-q]].

## Formulario

:::formula[Representación causal]
$$
y_t = \sum_{j=0}^{\infty} \psi_j\,\varepsilon_{t-j}, \qquad \psi(z) = \frac{\theta(z)}{\phi(z)}
$$

- $\psi_j$: pesos de los choques pasados.
:::

:::formula[Representación invertible]
$$
\varepsilon_t = \sum_{j=0}^{\infty} \pi_j\,y_{t-j}, \qquad \pi(z) = \frac{\phi(z)}{\theta(z)}
$$

- $\pi_j$: pesos de los datos pasados.
:::
