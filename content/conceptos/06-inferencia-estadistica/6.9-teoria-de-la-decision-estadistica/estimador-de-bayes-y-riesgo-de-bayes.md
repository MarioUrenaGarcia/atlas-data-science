---
id: estimador-de-bayes-y-riesgo-de-bayes
titulo: Estimador de Bayes y riesgo de Bayes
titulo_en: Bayes estimator and Bayes risk
alias:
  - regla de Bayes
  - riesgo integrado
modulo: 6
submodulo: '6.9'
orden: 4
nivel: avanzado
prerrequisitos:
  - funcion-de-riesgo
  - teorema-de-bayes
etiquetas:
  - teoría de la decisión
  - inferencia bayesiana
  - riesgo
resumen: >
  El riesgo de Bayes promedia la función de riesgo con una distribución previa sobre el parámetro. La
  regla que lo minimiza es la que minimiza la pérdida esperada posterior: la media posterior con pérdida cuadrática.
formula: 'r(\pi, \delta) = \int_\Theta R(\theta, \delta)\,\pi(\theta)\,d\theta,\qquad \delta_\pi(x) = \arg\min_d \mathbb{E}[L(\theta, d) \mid X = x]'
visualizacion:
  componente: DecisionRiskViz
  parametros:
    modo: bayes
    n: 10
    a: 2
    b: 6
referencias:
  - clave: casella-berger
  - clave: gelman-bda
publicado: true
---

## Intuición

Las curvas de riesgo de varios estimadores se cruzan, y el minimax se queda con el peor caso. Pero si hay información previa (por ejemplo, años anteriores indican que la proporción de renovación suele estar entre 0.1 y 0.4), los valores de $\theta$ no pesan igual: no tiene sentido protegerse con el mismo cuidado contra $\theta = 0.9$ que contra $\theta = 0.25$. El riesgo de Bayes promedia cada curva de riesgo usando como pesos una distribución previa, y convierte cada estimador en un solo número.

El estimador que minimiza ese promedio es el estimador de Bayes. Encontrarlo resulta sencillo: basta, para cada resultado posible de la encuesta, con elegir la decisión que minimiza la pérdida esperada bajo la distribución posterior. Con pérdida cuadrática es la media posterior; con previa Beta y datos binomiales, una fórmula que mezcla la proporción observada con la media de la previa.

## Definición

:::definicion[Riesgo de Bayes y regla de Bayes]
Sea $\pi$ una distribución previa sobre $\Theta$. El **riesgo de Bayes** de una regla $\delta$ es
$$
r(\pi, \delta) = \int_\Theta R(\theta, \delta)\,\pi(\theta)\,d\theta.
$$
Una **regla de Bayes** $\delta_\pi$ minimiza $r(\pi, \delta)$. Si el riesgo de Bayes mínimo es finito, $\delta_\pi(x)$ minimiza para cada $x$ la pérdida esperada posterior:
$$
\delta_\pi(x) = \arg\min_{d} \int_\Theta L(\theta, d)\,\pi(\theta \mid x)\,d\theta.
$$
Con pérdida cuadrática es la media posterior; con pérdida absoluta, la mediana posterior.
:::

:::nota[Qué significa cada símbolo]
- $\pi(\theta)$: densidad previa; $\Theta$: espacio de parámetros; $R(\theta, \delta)$: riesgo; $r(\pi, \delta)$: riesgo de Bayes.
- $\delta_\pi$: regla de Bayes; $d$: decisión; $L$: pérdida; $\pi(\theta \mid x)$: densidad posterior dados los datos $x$.
:::

Para $X \sim \text{Bin}(n, \theta)$ y previa $\text{Beta}(a, b)$, la posterior es $\text{Beta}(a + x, b + n - x)$ y el estimador de Bayes con pérdida cuadrática es
$$
\delta_\pi(X) = \frac{X + a}{n + a + b} = \frac{n}{n + a + b}\cdot\frac{X}{n} + \frac{a + b}{n + a + b}\cdot\frac{a}{a + b}.
$$

## Cómo usar la visualización

Izquierda: curvas de riesgo de cuatro estimadores y, sombreada, la previa Beta. Derecha: el producto del riesgo por la previa; el área bajo cada curva, que se acumula conforme avanza la línea vertical, es su riesgo de Bayes. Al terminar, las lecturas indican cuál tiene el menor: el estimador de Bayes para esa misma previa.

Experimentos sugeridos:

1. Con la previa Beta(2, 6), observar que el estimador de Bayes tiene mucho riesgo cerca de $\theta = 1$, pero ahí la previa casi no pesa.
2. Cambiar la previa a Beta(1, 1), uniforme: el estimador de Bayes pasa a ser el de Laplace, $(X + 1)/(n + 2)$.
3. Subir $n$ a 100: la previa pierde importancia y los riesgos de Bayes se parecen.

## Ejemplo

Previa uniforme $\text{Beta}(1, 1)$, $n = 10$ y pérdida cuadrática.

1. Proporción observada: $r = \int_0^1 \frac{\theta(1-\theta)}{10}\,d\theta = \frac{1}{10}\cdot\frac{1}{6} = 0.0167$.
2. Laplace, $(X+1)/12$: $r = \int_0^1 \frac{10\theta(1-\theta) + (1-2\theta)^2}{144}\,d\theta = \frac{10/6 + 1/3}{144} = \frac{2}{144} = 0.0139$.
3. Constante 1/2: $r = \int_0^1 (\theta - 1/2)^2\,d\theta = 1/12 = 0.0833$.
4. El de Laplace, que es la media posterior con previa uniforme, tiene el menor riesgo de Bayes: $1/(6(n+2)) = 1/72$.

:::figura[Previa uniforme: el estimador de Bayes es el de Laplace y la curva de la previa sombreada es plana, así que el riesgo de Bayes es el promedio simple de cada curva.]{componente="DecisionRiskViz"}
```yaml
modo: bayes
n: 10
a: 1
b: 1
```
:::

## Propiedades

- **Cálculo punto por punto:** minimizar el riesgo de Bayes equivale a minimizar la pérdida posterior para cada $x$.
- **Admisibilidad:** con una previa de soporte completo y riesgo de Bayes finito, la regla de Bayes única es admisible.
- **Contracción:** la media posterior encoge la estimación hacia la media de la previa, con un peso que decrece con $n$.
- **Relación con minimax:** una regla de Bayes con riesgo constante es minimax; la previa correspondiente es la menos favorable.
- **Consistencia:** con $n$ grande, el estimador de Bayes se acerca al de máxima verosimilitud para cualquier previa con densidad positiva en el valor verdadero.

:::figura[Cien clientes con la previa Beta(2, 6): los datos dominan, las curvas de riesgo se juntan y los riesgos de Bayes se parecen mucho.]{componente="DecisionRiskViz"}
```yaml
modo: bayes
n: 100
a: 2
b: 6
```
:::

## Errores comunes

- **Confundir el riesgo de Bayes con el riesgo posterior.** El primero promedia sobre $\theta$ y sobre los datos antes de observarlos; el segundo es la pérdida esperada posterior después de ver $x$.
- **Creer que el estimador de Bayes solo tiene sentido para quien cree en la previa.** También es una herramienta frecuentista para construir reglas admisibles y minimax.
- **Usar la media posterior con otra pérdida.** Con pérdida absoluta la regla de Bayes es la mediana posterior.

:::figura[Previa concentrada Beta(10, 20) con 10 clientes: el estimador de Bayes tiene un riesgo grande lejos de 1/3, pero su riesgo de Bayes es el menor porque la previa casi no pesa ahí.]{componente="DecisionRiskViz"}
```yaml
modo: bayes
n: 10
a: 10
b: 20
```
:::

## Conexiones

Promedia la [[funcion-de-riesgo]] con una [[distribucion-a-priori]] y se calcula con la [[distribucion-posterior]] que da el [[teorema-de-bayes]]; el caso binomial es el [[modelo-beta-binomial]]. Con riesgo constante es [[estimador-minimax]], y es la vía principal para probar [[admisibilidad]]. Las [[estimadores-de-contraccion|reglas de contracción]] son estimadores de Bayes o empíricos de Bayes.

## Formulario

:::formula[Riesgo de Bayes]
$$
r(\pi, \delta) = \int_\Theta R(\theta, \delta)\,\pi(\theta)\,d\theta
$$

- $\pi$: previa; $R(\theta, \delta)$: riesgo de la regla $\delta$; $\Theta$: espacio de parámetros.
:::

:::formula[Regla de Bayes]
$$
\delta_\pi(x) = \arg\min_{d} \int_\Theta L(\theta, d)\,\pi(\theta \mid x)\,d\theta
$$

- $L$: pérdida; $\pi(\theta \mid x)$: posterior; $d$: decisión.
:::

:::formula[Estimador de Bayes binomial con previa Beta]
$$
\delta_\pi(X) = \frac{X + a}{n + a + b} = \frac{n}{n + a + b}\cdot\frac{X}{n} + \frac{a + b}{n + a + b}\cdot\frac{a}{a + b}
$$

- $X$: éxitos en $n$ ensayos; $a$, $b$: parámetros de la previa; $a/(a+b)$: media de la previa.
:::

:::formula[Riesgo de Bayes de la regla de Laplace con previa uniforme]
$$
r\Big(\text{U}(0,1),\ \frac{X+1}{n+2}\Big) = \frac{1}{6(n+2)}
$$

- $\text{U}(0,1)$: previa uniforme; $n$: número de ensayos.
:::
