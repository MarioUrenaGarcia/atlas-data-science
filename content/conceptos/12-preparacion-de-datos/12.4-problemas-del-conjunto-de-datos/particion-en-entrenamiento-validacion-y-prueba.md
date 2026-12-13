---
id: particion-en-entrenamiento-validacion-y-prueba
titulo: Partición en entrenamiento, validación y prueba
titulo_en: Train, validation and test split
alias:
  - train test split
  - conjunto de prueba
  - conjunto de validación
  - holdout
  - retención
modulo: 12
submodulo: '12.4'
orden: 6
nivel: intermedio
prerrequisitos:
  - fuga-de-datos
  - distribucion-binomial
etiquetas:
  - evaluación
  - validación
  - partición
  - generalización
resumen: >
  Los datos se reparten al azar en tres partes: entrenamiento para ajustar el modelo, validación para elegir entre
  modelos e hiperparámetros, y prueba para estimar una sola vez el desempeño con datos nunca usados.
formula: '\operatorname{de}(\widehat{\text{exactitud}}) = \sqrt{\frac{p\,(1 - p)}{n_{\text{prueba}}}}'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: particion
    tipo: particion
    prueba: 0.2
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Un profesor que quiere saber si sus alumnos aprendieron no les pone en el examen los mismos ejercicios que resolvieron en clase: eso mediría memoria. Un modelo enfrenta el mismo riesgo. Evaluado con los datos con que se ajustó, casi siempre luce mejor de lo que es.

Por eso los datos se reparten al azar en tres partes. Con el **entrenamiento** se ajusta el modelo. Con la **validación** se comparan variantes: qué variables usar, qué tan complejo hacerlo, qué hiperparámetros elegir. Como esa comparación también es una forma de ajuste, la validación acaba "gastada": el modelo elegido es, en parte, el que tuvo suerte con ella. La **prueba** se guarda bajo llave y se usa una sola vez, al final, para estimar cómo le irá al modelo con datos nuevos.

El reparto implica un compromiso. Una prueba pequeña deja más datos para aprender, pero su estimación es ruidosa: con 20 casos de prueba, un modelo con 80 % de exactitud real puede dar 65 % o 95 % según qué casos tocaron.

## Definición

:::definicion[Partición en tres conjuntos]
Dado un conjunto de $n$ observaciones, se permuta al azar y se divide en tres subconjuntos disjuntos de tamaños $n_{\text{ent}}$, $n_{\text{val}}$ y $n_{\text{prueba}}$, con $n_{\text{ent}} + n_{\text{val}} + n_{\text{prueba}} = n$:

- el modelo se ajusta solo con el entrenamiento;
- las decisiones de diseño se toman comparando el error en validación;
- el error en prueba se calcula una vez, con el modelo final.

Si el modelo tiene exactitud real $p$ y los casos de prueba son independientes, el número de aciertos sigue una distribución binomial y la exactitud estimada tiene desviación estándar

$$
\operatorname{de}(\widehat{\text{exactitud}}) = \sqrt{\frac{p\,(1 - p)}{n_{\text{prueba}}}}.
$$
:::

:::nota[Qué significa cada símbolo]
- $n$: número total de observaciones.
- $n_{\text{ent}}$, $n_{\text{val}}$, $n_{\text{prueba}}$: tamaños de entrenamiento, validación y prueba.
- $p$: exactitud real del modelo, la proporción de aciertos que tendría con infinitos datos nuevos.
- $\widehat{\text{exactitud}}$: proporción de aciertos en la prueba.
- $\operatorname{de}$: desviación estándar de esa estimación entre particiones posibles.
:::

## Cómo usar la visualización

La rejilla tiene 100 filas que se reparten una por una entre entrenamiento, validación y prueba, cada parte con su color. El histograma reúne la exactitud estimada en 300 particiones al azar para un modelo cuya exactitud real es 0.8. El encabezado calcula la desviación teórica con el tamaño de prueba elegido.

Experimentos sugeridos: bajar la proporción de prueba a 0.05 y observar cómo se ensancha el histograma; subirla a 0.5 y notar que se angosta, a costa de dejar menos filas para entrenar.

## Ejemplo

Se tienen 1000 radiografías para un clasificador de fracturas.

1. Partición 70/15/15: 700 de entrenamiento, 150 de validación y 150 de prueba.
2. Se ajustan cinco modelos con las 700 y se elige el de menor error en validación, con exactitud 0.86.
3. Ese 0.86 está sesgado hacia arriba: entre cinco modelos, el elegido es el que mejor le fue con esas 150 radiografías.
4. El modelo elegido obtiene 0.83 en la prueba. Si la exactitud real fuera 0.83, la desviación de la estimación sería $\sqrt{0.83 \times 0.17 / 150} = 0.031$.
5. Un intervalo aproximado de dos desviaciones va de 0.77 a 0.89.

:::figura[Prueba con 50 % de las filas: la exactitud estimada se concentra cerca de 0.8, con desviación cercana a 0.057.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: particion
prueba: 0.5
```
:::

## Propiedades

- **La incertidumbre de la prueba baja con la raíz de su tamaño.** Cuadruplicar la prueba solo reduce a la mitad la desviación.
- **Más prueba implica menos entrenamiento.** Con pocos datos, la validación cruzada aprovecha mejor las filas que una partición fija.
- **La partición debe imitar el uso.** Si el modelo predecirá el futuro, la prueba debe ser posterior; si predecirá entidades nuevas, deben ser entidades que no estén en el entrenamiento, como en la [[particion-por-grupos]].

:::figura[Prueba de 10 filas: la desviación teórica de la exactitud estimada es 0.126, el doble que con 40 filas (0.063), y el histograma se ensancha en la misma medida.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: particion
prueba: 0.1
```
:::

## Errores comunes

- **Usar la prueba para elegir el modelo.** Al hacerlo, se convierte en validación y deja de dar una estimación honesta.
- **Confiar en una prueba muy pequeña.** Con 5 casos, una exactitud de 1.0 es compatible con un modelo mediocre.

:::figura[Error de usar una prueba diminuta: con 5 casos, la exactitud estimada de un modelo de 0.8 salta casi siempre entre 0.4 y 1.0 según la partición.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: particion
prueba: 0.05
```
:::

- **Preprocesar antes de partir.** Escalar, imputar o seleccionar variables con todos los datos produce [[fuga-de-datos]].

## Conexiones

La partición previene la [[fuga-de-datos]] y se refina con la [[particion-estratificada]], que conserva las proporciones de clases, y la [[particion-por-grupos]], que respeta entidades. El número de aciertos en prueba sigue una [[distribucion-binomial]], y su variabilidad es la [[desviacion-estandar]] de una proporción. Las métricas que se estiman vienen de [[metricas-de-negocio-vs-metricas-del-modelo]].

## Formulario

:::formula[Tamaños de la partición]
$$
n = n_{\text{ent}} + n_{\text{val}} + n_{\text{prueba}}
$$

- $n$: total de observaciones; $n_{\text{ent}}$, $n_{\text{val}}$, $n_{\text{prueba}}$: tamaños de cada conjunto.
:::

:::formula[Desviación de la exactitud estimada]
$$
\operatorname{de}(\widehat{\text{exactitud}}) = \sqrt{\frac{p\,(1 - p)}{n_{\text{prueba}}}}
$$

- $p$: exactitud real del modelo.
- $n_{\text{prueba}}$: número de casos de prueba.
- $\widehat{\text{exactitud}}$: proporción de aciertos observada en la prueba.
:::
