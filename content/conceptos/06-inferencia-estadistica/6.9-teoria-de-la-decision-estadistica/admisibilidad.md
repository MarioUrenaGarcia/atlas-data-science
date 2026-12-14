---
id: admisibilidad
titulo: Admisibilidad
titulo_en: Admissibility
alias:
  - regla admisible
  - regla inadmisible
  - dominancia
modulo: 6
submodulo: '6.9'
orden: 5
nivel: avanzado
prerrequisitos:
  - estimador-de-bayes-y-riesgo-de-bayes
etiquetas:
  - teoría de la decisión
  - dominancia
  - comparación de estimadores
resumen: >
  Una regla es inadmisible si otra tiene riesgo menor o igual en todo valor del parámetro y menor en
  alguno. Las reglas admisibles son las que no pueden mejorarse en todas partes a la vez.
formula: '\nexists\, \delta^{\prime}:\ R(\theta, \delta^{\prime}) \le R(\theta, \delta)\ \forall \theta,\ \text{con } < \text{ para algún } \theta'
visualizacion:
  componente: DecisionRiskViz
  parametros:
    modo: riesgo
    n: 10
    perdida: cuadratica
    destacar: admisibilidad
referencias:
  - clave: casella-berger
  - clave: wasserman
publicado: true
---

## Intuición

Un analista estima la proporción de clientes que renuevan con una encuesta de 10 personas, pero por descuido solo usa las primeras 5 respuestas. Su estimador no es absurdo: es insesgado y razonable. Sin embargo, la proporción calculada con las 10 respuestas tiene menor riesgo para cualquier valor verdadero de la proporción. No hay ningún escenario en que convenga el estimador del analista. Se dice que está dominado y que es inadmisible.

La admisibilidad es el requisito mínimo para una regla de decisión: que no exista otra que sea al menos igual de buena en todos los casos y mejor en alguno. No dice cuál elegir entre las admisibles, que suelen ser muchas y con curvas de riesgo que se cruzan, pero sí descarta las que se pueden mejorar sin costo. El resultado más sorprendente de esta teoría es que la media muestral, el estimador más natural, es inadmisible para estimar tres o más medias normales a la vez.

## Definición

:::definicion[Admisibilidad]
La regla $\delta^{\prime}$ **domina** a $\delta$ si
$$
R(\theta, \delta^{\prime}) \le R(\theta, \delta) \text{ para todo } \theta \in \Theta \quad \text{y} \quad R(\theta_0, \delta^{\prime}) < R(\theta_0, \delta) \text{ para algún } \theta_0.
$$
La regla $\delta$ es **inadmisible** si existe alguna regla que la domina, y **admisible** si no existe.
:::

:::teorema[Las reglas de Bayes son admisibles]
Si $\delta_\pi$ es la única regla de Bayes para una previa $\pi$ (o si $\pi$ tiene densidad positiva en todo $\Theta$ y los riesgos son continuos), entonces $\delta_\pi$ es admisible.
:::

:::demostracion
Si alguna $\delta^{\prime}$ dominara a $\delta_\pi$, al promediar con $\pi$ se tendría $r(\pi, \delta^{\prime}) \le r(\pi, \delta_\pi)$, así que $\delta^{\prime}$ también sería regla de Bayes. Si la regla de Bayes es única, $\delta^{\prime} = \delta_\pi$, lo que contradice la desigualdad estricta. En el segundo caso, la desigualdad estricta en $\theta_0$ se extiende por continuidad a un intervalo con probabilidad previa positiva y da $r(\pi, \delta^{\prime}) < r(\pi, \delta_\pi)$, imposible.
:::

:::nota[Qué significa cada símbolo]
- $\delta$, $\delta^{\prime}$: reglas de decisión; $R(\theta, \delta)$: riesgo; $\Theta$: espacio de parámetros; $\theta_0$: un valor del parámetro.
- $\delta_\pi$: regla de Bayes para la previa $\pi$; $r(\pi, \delta)$: riesgo de Bayes.
:::

## Cómo usar la visualización

Se trazan las curvas de riesgo de la proporción con los 10 clientes ($X/n$), la proporción con solo la mitad de los clientes y el estimador minimax. La franja sombreada entre las dos primeras muestra que la curva de la mitad queda siempre por encima: es inadmisible. En cambio, $X/n$ y la minimax se cruzan, y ninguna domina a la otra.

Experimentos sugeridos:

1. Recorrer todo el intervalo y comprobar que la curva de la mitad nunca cruza a la de $X/n$.
2. Observar los cruces entre $X/n$ y la minimax: las dos son admisibles.
3. Cambiar a pérdida absoluta: la dominancia de $X/n$ sobre la mitad se mantiene.

## Ejemplo

Con pérdida cuadrática y $n = 10$:

1. Proporción con 10 clientes: $R = \theta(1 - \theta)/10$.
2. Proporción con 5 clientes: $R = \theta(1 - \theta)/5$, exactamente el doble para todo $\theta \in (0, 1)$. Está dominada.
3. Proporción con 10 clientes contra la minimax $(X + \sqrt{10}/2)/(10 + \sqrt{10})$, de riesgo constante $1/(4(\sqrt{10}+1)^2) = 0.0144$: en $\theta = 0.5$, $X/n$ tiene 0.025 (pierde); en $\theta = 0.1$, 0.009 (gana). Se cruzan, y las dos son admisibles.
4. La regla constante $\delta = 1/2$ también es admisible: nadie le gana en $\theta = 1/2$, donde su riesgo es 0.

:::figura[Pérdida absoluta: la proporción con la mitad de los clientes sigue dominada, aunque la distancia entre las curvas cambia de forma.]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 10
perdida: absoluta
destacar: admisibilidad
```
:::

## Propiedades

- **Requisito mínimo:** ser admisible no implica ser bueno; la regla constante es admisible y casi nunca útil.
- **Reglas de Bayes:** con previas de soporte completo son admisibles, y en muchos problemas toda regla admisible es de Bayes o límite de reglas de Bayes (teorema de la clase completa).
- **Paradoja de Stein:** con $p \ge 3$ medias normales y pérdida cuadrática total, $\bar{\mathbf{X}}$ es dominada por el estimador de James-Stein.
- **Minimax e inadmisible no se excluyen:** la media en dimensión 3 o más es minimax e inadmisible.
- **Usar menos datos de los disponibles** suele producir reglas inadmisibles.

:::figura[Veinte clientes: el estimador con la mitad usa 10 respuestas y su riesgo sigue siendo el doble que el de usar las 20.]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 20
perdida: cuadratica
destacar: admisibilidad
```
:::

## Errores comunes

- **Creer que admisible significa óptimo.** Solo significa que no se puede mejorar en todas partes a la vez.
- **Pensar que los estimadores insesgados de varianza mínima son siempre admisibles.** La media de tres o más normales es un contraejemplo.
- **Declarar inadmisible una regla porque otra gana en algunos valores.** La dominancia exige ganar o empatar en todos.

:::figura[Con un solo cliente, la regla de la mitad usa también una respuesta y coincide con X/n: ninguna domina a la otra.]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 1
perdida: cuadratica
destacar: admisibilidad
```
:::

## Conexiones

Se define con la [[funcion-de-riesgo]] y se demuestra a menudo con el [[estimador-de-bayes-y-riesgo-de-bayes]]. Su contraejemplo más famoso es la [[paradoja-de-stein]], resuelta por el [[estimador-de-james-stein]]; la relación con el [[estimador-minimax]] es independiente.

## Formulario

:::formula[Dominancia]
$$
R(\theta, \delta^{\prime}) \le R(\theta, \delta)\ \ \forall \theta \in \Theta,\qquad R(\theta_0, \delta^{\prime}) < R(\theta_0, \delta) \text{ para algún } \theta_0
$$

- $\delta^{\prime}$ domina a $\delta$; $\Theta$: espacio de parámetros; $\theta_0$: punto donde la mejora es estricta.
:::

:::formula[Admisibilidad]
$$
\delta \text{ es admisible} \iff \nexists\, \delta^{\prime} \text{ que domine a } \delta
$$

- $\nexists$: no existe; $\iff$: si y solo si.
:::

:::formula[Riesgo de la proporción con m de n respuestas]
$$
R\Big(\theta, \frac{X_m}{m}\Big) = \frac{\theta(1-\theta)}{m} \ge \frac{\theta(1-\theta)}{n}
$$

- $X_m$: éxitos entre las primeras $m$ respuestas; $m < n$; la desigualdad es estricta en $(0, 1)$.
:::
