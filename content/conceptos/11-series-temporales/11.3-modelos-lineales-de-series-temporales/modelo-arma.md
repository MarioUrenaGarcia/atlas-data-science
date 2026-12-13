---
id: modelo-arma
titulo: Modelo ARMA
titulo_en: ARMA model
alias:
  - ARMA(p, q)
  - modelo autorregresivo de promedios móviles
modulo: 11
submodulo: '11.3'
orden: 3
nivel: intermedio
prerrequisitos:
  - modelo-autorregresivo-ar-p
  - modelo-de-promedios-moviles-ma-q
etiquetas:
  - modelos lineales
  - parsimonia
  - estacionariedad
  - pronóstico
resumen: >
  Un modelo ARMA(p, q) combina p rezagos de la serie con q choques pasados. Describe con pocos parámetros
  dependencias que requerirían un AR o un MA de orden muy alto, y ni su ACF ni su PACF se cortan.
formula: '\phi(B)\,y_t = c + \theta(B)\,\varepsilon_t'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: arma
    ar: [0.8]
    ma: [-0.3]
referencias:
  - clave: brockwell-davis
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Algunas series tienen dos clases de memoria a la vez. La inflación mensual depende de la del mes pasado, por inercia de precios, y también de choques recientes que tardan un mes en asimilarse, como un aumento de tarifas. Un AR puro necesitaría muchos rezagos para imitar el efecto de los choques; un MA puro, muchos términos para imitar la inercia. El **modelo ARMA** junta las dos partes y suele bastar con pocos parámetros de cada una.

Esa economía de parámetros es su virtud principal: un ARMA(1,1) con dos coeficientes puede tener una ACF que un AR necesitaría ocho rezagos para aproximar. La contrapartida es que su huella es menos clara: ni la ACF ni la PACF se cortan; ambas decaen después de los primeros rezagos, y el orden se elige más bien con criterios de información.

## Definición

:::definicion[Modelo ARMA(p, q)]
Un proceso sigue un **modelo ARMA$(p, q)$** si

$$
y_t = c + \phi_1 y_{t-1} + \cdots + \phi_p y_{t-p} + \varepsilon_t + \theta_1 \varepsilon_{t-1} + \cdots + \theta_q \varepsilon_{t-q},
$$

es decir, $\phi(B)\,y_t = c + \theta(B)\,\varepsilon_t$. Es estacionario y causal si las raíces de $\phi(z)$ están fuera del círculo unitario, e invertible si lo están las de $\theta(z)$. Se supone además que $\phi$ y $\theta$ no tienen raíces comunes. En la forma causal, $y_t = \mu + \sum_{j \ge 0} \psi_j \varepsilon_{t-j}$ con $\psi(z) = \theta(z)/\phi(z)$.
:::

:::nota[Qué significa cada símbolo]
- $\phi_i$: coeficientes autorregresivos; $\theta_j$: coeficientes de promedios móviles.
- $p$, $q$: órdenes; $c$: constante; $\varepsilon_t$: ruido blanco.
- $\phi(B)$, $\theta(B)$: polinomios en el operador de rezago $B$.
- $\psi_j$: pesos de la representación de promedio móvil infinito; $\mu$: media.
:::

## Cómo usar la visualización

Los controles fijan $\phi_1$, $\phi_2$, $\theta_1$, $\theta_2$ y la longitud $n$. Al reproducir, la serie aparece por tramos y se recalculan la ACF y la PACF muestrales junto a las teóricas. El plano complejo muestra las raíces del AR como cruces y las del MA como círculos. Las lecturas indican si el modelo es estacionario e invertible y dan la varianza con $\sigma^2 = 1$ y $\rho(1)$.

Experimentos sugeridos: con $\phi_1 = 0.6$ y $\theta_1 = -0.6$, ver que la cruz y el círculo coinciden, se cancelan y la ACF teórica es cero en todos los rezagos; con $\phi_1 = 0.9$ y $\theta_1 = 0.5$, comparar la ACF con la de un AR(1) de coeficiente 0.9; observar que en un ARMA ni la ACF ni la PACF se cortan.

## Ejemplo

ARMA(1,1) con $\phi = 0.6$, $\theta = 0.4$ y $\sigma^2 = 1$.

1. Pesos $\psi$: $\psi_0 = 1$, $\psi_1 = \phi + \theta = 1.0$, $\psi_2 = \phi\,\psi_1 = 0.6$, $\psi_3 = 0.36$.
2. Varianza: $\gamma(0) = \sum \psi_j^2 = 1 + \frac{1}{1 - 0.36} = 1 + 1.5625 = 2.5625$.
3. Autocorrelación: $\rho(1) = \dfrac{(1 + \phi\theta)(\phi + \theta)}{1 + 2\phi\theta + \theta^2} = \dfrac{1.24 \times 1}{1.64} = 0.756$, y $\rho(h) = 0.6\,\rho(h - 1)$ para $h \ge 2$.

:::figura[El ARMA(1,1) del ejemplo con φ = 0.6 y θ = 0.4: varianza 2.5625 y ρ(1) = 0.756, después cada rezago multiplica por 0.6.]{componente="ARMAGenerator"}
```yaml
modo: arma
ar: [0.6]
ma: [0.4]
```
:::

## Propiedades

- **ACF y PACF decaen.** Después de los primeros $q$ rezagos, la ACF sigue la recursión del AR.
- **Parsimonia.** Un ARMA de órdenes bajos aproxima procesos que requerirían AR o MA largos.
- **Cancelación de raíces.** Si $\phi$ y $\theta$ comparten una raíz, el modelo se reduce y los parámetros no son identificables.

:::figura[Con φ = 0.6 y θ = -0.6 las raíces coinciden en 1.67 y se cancelan: la ACF teórica es cero y la serie es ruido blanco.]{componente="ARMAGenerator"}
```yaml
modo: arma
ar: [0.6]
ma: [-0.6]
```
:::

## Errores comunes

- **Ajustar órdenes altos en ambas partes.** Aumenta el riesgo de raíces casi comunes y estimaciones inestables.
- **Leer el orden en la ACF o la PACF.** En un ARMA ninguna se corta; se usan criterios de información.
- **Olvidar comprobar invertibilidad.** Las estimaciones fuera de la región invertible indican problemas de ajuste.

## Conexiones

Combina el [[modelo-autorregresivo-ar-p]] y el [[modelo-de-promedios-moviles-ma-q]], requiere [[invertibilidad-y-causalidad]] y se generaliza al [[modelo-arima]] para series no estacionarias. Sus órdenes se eligen con [[criterios-de-informacion-en-series-temporales]].

## Formulario

:::formula[Modelo ARMA(p, q)]
$$
\phi(B)\,y_t = c + \theta(B)\,\varepsilon_t
$$

- $\phi(B) = 1 - \phi_1 B - \cdots - \phi_p B^p$; $\theta(B) = 1 + \theta_1 B + \cdots + \theta_q B^q$.
:::

:::formula[Pesos psi]
$$
\psi_j = \theta_j + \sum_{i=1}^{\min(j, p)} \phi_i\,\psi_{j-i}, \quad \psi_0 = 1
$$

- $\theta_j = 0$ para $j > q$; $\psi_j$: efecto del choque de hace $j$ periodos.
:::

:::formula[ACF de un ARMA(1,1) en el rezago 1]
$$
\rho(1) = \frac{(1 + \phi\theta)(\phi + \theta)}{1 + 2\phi\theta + \theta^2}
$$

- $\phi$, $\theta$: coeficientes del ARMA(1,1).
:::
