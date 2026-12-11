---
id: matriz-de-costos-y-decisiones-sensibles-al-costo
titulo: Matriz de costos y decisiones sensibles al costo
titulo_en: Cost matrix and cost-sensitive decisions
alias:
  - aprendizaje sensible al costo
  - costo esperado
  - umbral de Bayes
modulo: 13
submodulo: '13.2'
orden: 24
nivel: basico
prerrequisitos:
  - umbral-de-decision
relaciones:
  - tipo: relacionado
    id: curvas-de-ganancia-y-de-lift
etiquetas:
  - costos
  - riesgo de Bayes
  - umbral óptimo
  - decisión
  - errores asimétricos
resumen: >
  Tabla que asigna un costo a cada combinación de clase real y decisión. Con probabilidades calibradas, la
  decisión de menor costo esperado se obtiene con un umbral que depende solo de esos costos.
formula: '\mathbb{E}[\text{costo}] = \frac{c_{FP}\,FP + c_{FN}\,FN}{n}, \qquad t^{*} = \frac{c_{FP}}{c_{FP} + c_{FN}}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: costos
    valores:
      umbral: 0.5
      cfp: 1
      cfn: 9
      prevalencia: 0.1
      separacion: 2
    casos:
      - nombre: 'Mantenimiento de turbinas'
        descripcion: 'Una falla no detectada cuesta nueve veces una inspección innecesaria: el umbral óptimo baja a 0.1 y el costo es mucho menor que con 0.5.'
        valores: {umbral: 0.5, cfp: 1, cfn: 9, prevalencia: 0.1, separacion: 2}
      - nombre: 'Falsas alarmas caras'
        descripcion: 'Si una falsa alarma cuesta cinco veces una falla perdida, el umbral óptimo sube a 0.83.'
        valores: {umbral: 0.5, cfp: 5, cfn: 1, prevalencia: 0.1, separacion: 2}
      - nombre: 'Umbral óptimo aplicado'
        descripcion: 'Con costos 1 y 9 y el umbral en 0.1, el punto negro queda en el mínimo de la curva.'
        valores: {umbral: 0.1, cfp: 1, cfn: 9, prevalencia: 0.1, separacion: 2}
referencias:
  - clave: hastie-esl
  - clave: bishop
  - clave: murphy
publicado: true
---

## Intuición

Una planta eléctrica usa un modelo que estima la probabilidad de que una turbina falle en el próximo mes. Si se manda a inspección y no tenía nada, se pierde el costo de la inspección. Si no se manda y falla, se pierde mucho más: la reparación, la energía no generada y quizá daños mayores. Tratar ambos errores como iguales, que es lo que hacen la exactitud y el umbral de 0.5, lleva a decisiones malas.

La matriz de costos pone precio a cada combinación de realidad y decisión. Con ella, la pregunta deja de ser cuántos errores se cometen y pasa a ser cuánto cuestan. Para una turbina con probabilidad $p$ de fallar, inspeccionarla cuesta, en promedio, $(1 - p)$ veces el costo de una inspección innecesaria; no inspeccionarla cuesta $p$ veces el costo de una falla. Conviene inspeccionar cuando lo primero es menor.

De esa comparación sale un umbral que depende solo de los costos: si una falla cuesta nueve veces una inspección, conviene inspeccionar en cuanto la probabilidad de falla supera el 10 %. El modelo no cambia; cambia la regla con que se usan sus probabilidades.

## Definición

:::definicion[Matriz de costos y costo esperado]
Una **matriz de costos** asigna un costo $c_{ij}$ a decidir la clase $j$ cuando la clase real es $i$. Con aciertos de costo cero, $c_{FP}$ y $c_{FN}$ son los costos de un falso positivo y de un falso negativo, y el costo medio de una regla en $n$ casos es
$$
\overline{\text{costo}} = \frac{c_{FP}\,FP + c_{FN}\,FN}{n}.
$$
:::

:::teorema[Umbral de menor costo]
Si $p = P(Y = 1 \mid \mathbf{x})$, predecir positivo tiene costo esperado $(1 - p)\,c_{FP}$ y predecir negativo $p\,c_{FN}$. La decisión de menor costo es predecir positivo si
$$
p \ge t^{*} = \frac{c_{FP}}{c_{FP} + c_{FN}}.
$$
:::

:::nota[Qué representa cada elemento]
- $c_{FP}$ = el costo de inspeccionar una turbina sana.
- $c_{FN}$ = el costo de una falla que no se anticipó.
- $t^{*}$ = la probabilidad de falla a partir de la cual conviene inspeccionar.
:::

:::nota[Qué hace cada parámetro]
- **$c_{FN}$:** si aumenta respecto a $c_{FP}$, el umbral óptimo baja y se inspecciona más.
- **$c_{FP}$:** si aumenta, el umbral óptimo sube y se inspecciona menos.
- **$t$, umbral elegido:** el costo medio es mínimo cerca de $t^{*}$ cuando las probabilidades están calibradas.
- **$\pi$ y $d$:** cambian el costo mínimo alcanzable, pero no el umbral óptimo sobre probabilidades calibradas.
:::

:::nota[Qué significa cada símbolo]
- $c_{ij}$: costo de decidir $j$ cuando la clase real es $i$; $c_{FP}$, $c_{FN}$: costos de los dos errores.
- $FP$, $FN$: número de falsos positivos y negativos; $n$: casos; $p$: probabilidad de la clase positiva; $t^{*}$: umbral óptimo.
:::

## Cómo usar la visualización

La curva es el costo medio por caso para cada umbral de probabilidad, con las probabilidades exactas de un modelo calibrado. La línea punteada es el umbral óptimo $c_{FP}/(c_{FP} + c_{FN})$ y el punto negro, el umbral elegido; la tabla muestra su matriz de confusión. La fórmula calcula el costo con las cuentas actuales. La reproducción recorre los umbrales.

Con los costos 1 y 9, compara el costo en el umbral 0.5 con el del óptimo. Invierte los costos y observa que el óptimo se mueve a la derecha. Reproduce y comprueba que el mínimo de la curva cae sobre la línea punteada.

## Ejemplo

Una inspección innecesaria cuesta 2000 pesos y una falla no anticipada, 50000.

1. Umbral óptimo: $t^{*} = 2000/(2000 + 50000) \approx 0.038$. Conviene inspeccionar en cuanto la probabilidad de falla supere 3.8 %.
2. Una turbina con $p = 0.1$: inspeccionar cuesta en promedio $0.9 \cdot 2000 = 1800$; no hacerlo, $0.1 \cdot 50000 = 5000$. Se inspecciona.
3. Una turbina con $p = 0.02$: inspeccionar cuesta $0.98 \cdot 2000 = 1960$; no hacerlo, $0.02 \cdot 50000 = 1000$. No se inspecciona.
4. En 200 turbinas con umbral 0.5 hubo $FP = 2$ y $FN = 8$: costo $\frac{2 \cdot 2000 + 8 \cdot 50000}{200} = 2020$ pesos por turbina.
5. Con el umbral óptimo hubo $FP = 30$ y $FN = 1$: costo $\frac{30 \cdot 2000 + 50000}{200} = 550$ pesos por turbina, aunque hay muchos más errores en total.

:::figura[Falsas alarmas caras: con c_FP = 5 y c_FN = 1, el umbral óptimo sube a 5/6 y el costo mínimo queda a la derecha.]{componente="MetricThreshold"}
```yaml
modo: costos
valores:
  umbral: 0.5
  cfp: 5
  cfn: 1
  prevalencia: 0.1
  separacion: 2
```
:::

## Propiedades

- **Solo importa el cociente:** multiplicar ambos costos por la misma constante no cambia el umbral óptimo.
- **Costos iguales:** con $c_{FP} = c_{FN}$, $t^{*} = 1/2$ y minimizar el costo es minimizar la tasa de error.
- **Requiere calibración:** si las probabilidades no son confiables, el umbral se elige con datos de validación minimizando el costo observado.
- **Aciertos con costo:** si los aciertos tienen costos $c_{00}$ y $c_{11}$, $t^{*} = \frac{c_{01} - c_{00}}{(c_{01} - c_{00}) + (c_{10} - c_{11})}$, con $c_{01}$ el costo de decidir positivo ante un negativo y $c_{10}$ el de decidir negativo ante un positivo.
- **Más errores pueden costar menos:** el umbral óptimo puede aumentar el número total de errores si los cambia por errores baratos.

:::figura[Umbral óptimo aplicado: con costos 1 y 9 y umbral 0.1, el punto queda en el mínimo de la curva de costo.]{componente="MetricThreshold"}
```yaml
modo: costos
valores:
  umbral: 0.1
  cfp: 1
  cfn: 9
  prevalencia: 0.1
  separacion: 2
```
:::

## Errores comunes

- **Usar el umbral 0.5 con errores de costo distinto.** Es óptimo solo si los dos errores cuestan lo mismo.
- **Optimizar la exactitud cuando importa el costo.** Un modelo con más aciertos puede costar más.
- **Aplicar la fórmula a puntuaciones no calibradas.** El umbral teórico supone probabilidades verdaderas.
- **Olvidar costos indirectos.** El costo de una falsa alarma incluye la confianza que se pierde en el sistema si las alarmas son frecuentes.

:::figura[Clases mejor separadas: con separación 3.5 el costo mínimo baja mucho; el umbral teórico sigue en 0.1, dado por los costos, y el mínimo de la curva queda cerca de él.]{componente="MetricThreshold"}
```yaml
modo: costos
valores:
  umbral: 0.1
  cfp: 1
  cfn: 9
  prevalencia: 0.1
  separacion: 3.5
```
:::

## Conexiones

Generaliza el [[umbral-de-decision]] a errores de costo distinto, a partir de la [[matriz-de-confusion]]. El costo esperado es una [[esperanza-matematica]] sobre la clase real, y la regla de menor costo es la decisión de Bayes con la [[probabilidad-condicional]] de cada clase. Las [[curvas-de-ganancia-y-de-lift]] sirven para la misma decisión cuando se fija un presupuesto.

## Formulario

:::formula[Costo medio]
$$
\overline{\text{costo}} = \frac{c_{FP}\,FP + c_{FN}\,FN}{n}
$$

- $c_{FP}$, $c_{FN}$: costos de los errores; $FP$, $FN$: número de errores de cada tipo; $n$: casos.
:::

:::formula[Comparación de costos esperados]
$$
\text{positivo si } (1 - p)\,c_{FP} \le p\,c_{FN}
$$

- $p$: probabilidad de la clase positiva del caso.
:::

:::formula[Umbral óptimo]
$$
t^{*} = \frac{c_{FP}}{c_{FP} + c_{FN}}
$$

- Probabilidad a partir de la cual conviene predecir positivo.
:::

:::formula[Umbral con costos de acierto]
$$
t^{*} = \frac{c_{01} - c_{00}}{(c_{01} - c_{00}) + (c_{10} - c_{11})}
$$

- $c_{ij}$: costo de decidir $j$ cuando la clase real es $i$.
:::
