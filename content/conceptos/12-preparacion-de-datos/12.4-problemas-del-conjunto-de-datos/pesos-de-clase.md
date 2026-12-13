---
id: pesos-de-clase
titulo: Pesos de clase
titulo_en: Class weights
alias:
  - ponderación por clase
  - aprendizaje sensible al costo
  - cost-sensitive learning
  - class weighting
modulo: 12
submodulo: '12.4'
orden: 4
nivel: intermedio
prerrequisitos:
  - submuestreo-y-sobremuestreo
etiquetas:
  - desbalance
  - función de pérdida
  - costos
  - clasificación
resumen: >
  Los pesos de clase multiplican la pérdida de cada observación según su clase, de modo que equivocarse con la clase
  rara cueste más. Logran el efecto del remuestreo sin descartar ni copiar filas.
formula: 'L = -\sum_{i=1}^{n} w_{y_i}\left[y_i \log \hat{p}_i + (1 - y_i)\log(1 - \hat{p}_i)\right]'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: remuestreo
    metodo: pesos
    proporcion: 0.08
    peso: 10
referencias:
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

Un hospital entrena un modelo para detectar sepsis, que aparece en 8 de cada 100 pacientes. Si cada error cuenta lo mismo, al modelo le conviene acertar con los 92 pacientes sin sepsis aunque se le escapen varios casos. Pero no es lo mismo mandar a casa a un paciente con sepsis que hacerle análisis de más a uno sano.

Los **pesos de clase** expresan esa diferencia dentro del entrenamiento. En lugar de cambiar los datos, se cambia el precio de cada error: un caso de sepsis mal clasificado pesa, por ejemplo, diez veces más en la función de pérdida que un paciente sano mal clasificado. El ajuste busca entonces una frontera que sacrifique algunos sanos para no perder enfermos. El resultado se parece al de sobremuestrear la clase rara, con una ventaja: no hay copias de filas, así que no aparecen puntos repetidos que el modelo pueda aprender de memoria, y no se descarta información como en el submuestreo.

## Definición

:::definicion[Pérdida con pesos de clase]
En clasificación binaria con probabilidad estimada $\hat{p}_i$, la entropía cruzada ponderada es

$$
L = -\sum_{i=1}^{n} w_{y_i}\left[y_i \log \hat{p}_i + (1 - y_i)\log(1 - \hat{p}_i)\right],
$$

con pesos $w_1$ para la clase positiva y $w_0$ para la negativa. Una elección usual es el peso inversamente proporcional a la frecuencia,

$$
w_c = \frac{n}{2\,n_c},
$$

que hace que las dos clases aporten la misma pérdida total.
:::

:::nota[Qué significa cada símbolo]
- $n$: número de observaciones de entrenamiento.
- $y_i \in \{0, 1\}$: clase de la observación $i$.
- $\hat{p}_i$: probabilidad de clase positiva que el modelo asigna a la observación $i$.
- $w_{y_i}$: peso de la clase a la que pertenece la observación $i$.
- $w_1$, $w_0$: pesos de la clase positiva y la negativa.
- $n_c$: número de observaciones de la clase $c$.
- $\log$: logaritmo natural.
- $L$: pérdida total que el ajuste minimiza.
:::

## Cómo usar la visualización

Los puntos grises son negativos y los de color, positivos. Al reproducir, el peso de la clase positiva crece desde 1 hasta el valor elegido; los positivos se agrandan para indicar cuánto pesan y la frontera continua se aleja de ellos hacia los negativos. La línea punteada es la frontera sin pesos. Las lecturas comparan, en una muestra de prueba aparte, la sensibilidad, la precisión y la exactitud balanceada antes y después.

Experimentos sugeridos: subir el peso a 30 y observar que la sensibilidad sigue creciendo mientras la precisión cae; poner el peso en 1 y comprobar que la frontera no se mueve.

## Ejemplo

Hay 1000 pacientes de entrenamiento, 80 con sepsis.

1. Pesos inversos a la frecuencia: $w_1 = \frac{1000}{2 \times 80} = 6.25$ y $w_0 = \frac{1000}{2 \times 920} = 0.543$.
2. Pérdida total de cada clase a igualdad de error por observación: $80 \times 6.25 = 500$ y $920 \times 0.543 = 500$. Las dos clases pesan lo mismo.
3. Un paciente con sepsis al que el modelo asigna $\hat{p} = 0.2$ aporta $-6.25 \log 0.2 = 6.25 \times 1.609 = 10.06$.
4. Un paciente sano con $\hat{p} = 0.8$, un error igual de grave en probabilidad, aporta $-0.543 \log 0.2 = 0.874$.

El primer error cuesta 11.5 veces más, y el ajuste lo evita con mayor empeño.

:::figura[Peso 6 sobre la clase positiva con 8 % de positivos: la frontera se desplaza hacia los negativos de forma parecida al sobremuestreo, sin duplicar puntos.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: pesos
proporcion: 0.08
peso: 6
```
:::

## Propiedades

- **Equivalen a repetir observaciones.** Con peso entero $w_1 = k$, la pérdida es la misma que si cada positivo apareciera $k$ veces; por eso el efecto se parece al del sobremuestreo.
- **Cuanto mayor el peso, más sensibilidad y menos precisión.** El peso fija el intercambio entre los dos tipos de error.

:::figura[Peso 30: la frontera se aleja mucho de los positivos; más del 90 % se detecta, a costa de que cerca de un tercio de las alertas sean falsas.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: pesos
proporcion: 0.08
peso: 30
```
:::

- **Descalibran las probabilidades** igual que el remuestreo: el modelo actúa como si la clase positiva fuera $w_1/w_0$ veces más frecuente en términos de momios.
- **Están relacionados con mover el umbral.** En un modelo bien especificado, multiplicar los momios por $w_1/w_0$ equivale a bajar el umbral de decisión a $\frac{w_0}{w_0 + w_1}$.

## Errores comunes

- **Ponderar también al evaluar.** Los pesos son parte del entrenamiento; las métricas de prueba se calculan con los datos tal cual están.
- **Tomar las probabilidades ponderadas como reales.** Un modelo con $w_1 = 10$ sobreestima el riesgo; si se necesitan probabilidades, se recalibran.
- **Elegir el peso por costumbre.** El peso adecuado refleja el costo relativo de los errores, como en [[metricas-de-negocio-vs-metricas-del-modelo]], no una regla fija.

:::figura[Error de usar peso 1 creyendo que corrige el desbalance: la frontera queda donde estaba y la sensibilidad no cambia.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: pesos
proporcion: 0.08
peso: 1
```
:::

## Conexiones

Son la alternativa sin cambio de datos al [[submuestreo-y-sobremuestreo]] y al [[smote]] para atender el [[desbalance-de-clases]]. La pérdida ponderada es una versión de la [[media-ponderada]] de las pérdidas individuales, y el peso refleja los costos de [[metricas-de-negocio-vs-metricas-del-modelo]]. La relación con el umbral es una consecuencia del [[teorema-de-bayes]].

## Formulario

:::formula[Entropía cruzada ponderada]
$$
L = -\sum_{i=1}^{n} w_{y_i}\left[y_i \log \hat{p}_i + (1 - y_i)\log(1 - \hat{p}_i)\right]
$$

- $n$: observaciones; $y_i$: clase observada; $\hat{p}_i$: probabilidad estimada.
- $w_{y_i}$: peso de la clase de la observación $i$.
:::

:::formula[Pesos inversos a la frecuencia]
$$
w_c = \frac{n}{2\,n_c}
$$

- $n_c$: observaciones de la clase $c$; $n$: total.
:::

:::formula[Umbral equivalente]
$$
\text{umbral} = \frac{w_0}{w_0 + w_1}
$$

- $w_0$, $w_1$: pesos de la clase negativa y la positiva.
:::
