---
id: smote
titulo: SMOTE
titulo_en: SMOTE (synthetic minority oversampling technique)
alias:
  - sobremuestreo sintético
  - synthetic minority oversampling technique
  - interpolación de la clase minoritaria
modulo: 12
submodulo: '12.4'
orden: 3
nivel: intermedio
prerrequisitos:
  - submuestreo-y-sobremuestreo
  - distancias
etiquetas:
  - desbalance
  - sobremuestreo
  - vecinos más cercanos
  - datos sintéticos
resumen: >
  SMOTE crea observaciones sintéticas de la clase minoritaria en el segmento que une a un punto minoritario con
  uno de sus k vecinos minoritarios más cercanos, en lugar de duplicar puntos existentes.
formula: '\mathbf{x}_{\text{nuevo}} = \mathbf{x}_i + u\,(\mathbf{x}_j - \mathbf{x}_i),\qquad u \sim U(0, 1)'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: remuestreo
    metodo: smote
    proporcion: 0.08
referencias:
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

El sobremuestreo aleatorio repite fraudes que ya existen: si un fraude se copia veinte veces, el modelo ve el mismo punto veinte veces y puede aprenderlo de memoria. **SMOTE** propone algo distinto: crear fraudes nuevos que se parezcan a los existentes sin ser copias.

La receta es geométrica. Se toma un fraude, se buscan sus fraudes vecinos más cercanos, se elige uno al azar y se coloca un punto nuevo en algún lugar del segmento que los une. El punto sintético es plausible porque está entre dos fraudes reales, pero no coincide con ninguno. Repetido muchas veces, el procedimiento llena la región de la clase minoritaria con puntos repartidos, no apilados, y la frontera del modelo se desplaza hacia la clase mayoritaria de forma más suave que con duplicados. Su punto débil es que no mira a la clase mayoritaria: si dos fraudes vecinos tienen en medio transacciones legítimas, SMOTE pone fraudes sintéticos justo ahí.

## Definición

:::definicion[SMOTE]
Sea $\{\mathbf{x}_1, \dots, \mathbf{x}_{n_1}\}$ el conjunto de observaciones de la clase minoritaria. Para crear un punto sintético:

1. se elige una observación minoritaria $\mathbf{x}_i$;
2. se calculan sus $k$ vecinos minoritarios más cercanos y se elige uno al azar, $\mathbf{x}_j$;
3. se sortea $u \sim U(0, 1)$ y se crea

$$
\mathbf{x}_{\text{nuevo}} = \mathbf{x}_i + u\,(\mathbf{x}_j - \mathbf{x}_i),
$$

con etiqueta de la clase minoritaria. Se repite hasta alcanzar la proporción deseada.
:::

:::nota[Qué significa cada símbolo]
- $n_1$: número de observaciones minoritarias.
- $\mathbf{x}_i$: observación minoritaria de partida.
- $\mathbf{x}_j$: uno de sus $k$ vecinos minoritarios más cercanos.
- $k$: número de vecinos considerados.
- $u$: número aleatorio uniforme entre 0 y 1; indica en qué parte del segmento cae el punto.
- $U(0, 1)$: distribución uniforme en el intervalo $[0, 1]$.
- $\mathbf{x}_{\text{nuevo}}$: punto sintético.
:::

## Cómo usar la visualización

Los puntos grises son negativos y los de color más oscuro, positivos reales. Al reproducir, aparecen los positivos sintéticos, de color más claro, uno tras otro, cada uno con una línea tenue que une a los dos positivos reales entre los que se generó. La frontera punteada es la original y la continua, la del modelo con los sintéticos. Las lecturas comparan sensibilidad y precisión en prueba antes y después.

Experimentos sugeridos: con proporción de positivos 0.03, observar que los sintéticos solo pueden caer entre los pocos positivos existentes, a veces sobre zonas con negativos; bajar los vecinos a 1 y ver que los sintéticos se concentran en segmentos cortos entre pares muy cercanos; cambiar el método a sobremuestreo aleatorio con la misma proporción y semilla, y comparar la sensibilidad y la precisión que se obtienen con cada uno.

## Ejemplo

Dos fraudes vecinos tienen coordenadas $\mathbf{x}_i = (1, 2)$ y $\mathbf{x}_j = (3, 5)$.

1. Diferencia: $\mathbf{x}_j - \mathbf{x}_i = (2, 3)$.
2. Si $u = 0.4$: $\mathbf{x}_{\text{nuevo}} = (1, 2) + 0.4\,(2, 3) = (1.8,\ 3.2)$.
3. Si $u = 0.9$: $(1, 2) + 0.9\,(2, 3) = (2.8,\ 4.7)$, casi en el vecino.
4. Todos los sintéticos posibles entre estos dos fraudes forman el segmento que los une; ninguno cae fuera de él.

:::figura[SMOTE con 3 % de positivos: los sintéticos llenan los segmentos entre los pocos positivos reales, incluso donde hay negativos en medio.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: smote
proporcion: 0.03
semilla: 21
```
:::

## Propiedades

- **No duplica observaciones.** Los sintéticos son distintos entre sí y de los originales, lo que reduce la memorización frente al sobremuestreo aleatorio.
- **Los sintéticos quedan dentro de la envolvente convexa de la clase minoritaria.** No exploran regiones nuevas; solo rellenan entre puntos existentes.
- **Depende de la distancia.** Las variables deben estar en escalas comparables antes de buscar vecinos.

:::figura[Con 20 % de positivos el efecto es menor: ya hay muchos positivos reales y los sintéticos cambian poco la frontera.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: smote
proporcion: 0.2
```
:::

## Errores comunes

- **Aplicar SMOTE antes de separar la prueba.** Los sintéticos se construyen con puntos que luego estarían en prueba y la evaluación queda contaminada.
- **Usarlo con variables categóricas codificadas como números.** Un punto entre "ciudad 1" y "ciudad 3" no es "ciudad 2"; hay variantes para categóricas.
- **Esperar que mejore cualquier modelo.** Con clases muy traslapadas, los sintéticos caen en zonas de la mayoritaria y aumentan las falsas alarmas.

:::figura[Error de esperar que siempre mejore: con este traslape entre clases, parte de los sintéticos cae en la orilla de la nube de positivos que toca a los negativos y la frontera se corre hacia estos. La sensibilidad sube de 0.84 a 0.91, pero la precisión baja de 0.82 a 0.60; si las falsas alarmas cuestan, el modelo empeora. La caída no depende de usar 10 vecinos: con 5 o con 1 la precisión baja de forma parecida.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: smote
proporcion: 0.08
vecinos: 10
semilla: 21
```
:::

## Conexiones

Es una variante del [[submuestreo-y-sobremuestreo]] que usa los vecinos más cercanos, como la [[imputacion-por-k-vecinos-mas-cercanos]], y depende de las [[distancias]] y de la [[estandarizacion]] previa. El punto sintético es una [[combinacion-lineal-y-espacio-generado|combinación convexa]] de dos observaciones, con peso dado por una [[distribucion-uniforme-continua]]. Sus alternativas sin datos sintéticos son los [[pesos-de-clase]].

## Formulario

:::formula[Punto sintético]
$$
\mathbf{x}_{\text{nuevo}} = \mathbf{x}_i + u\,(\mathbf{x}_j - \mathbf{x}_i), \qquad u \sim U(0, 1)
$$

- $\mathbf{x}_i$: observación minoritaria.
- $\mathbf{x}_j$: vecino minoritario elegido entre los $k$ más cercanos.
- $u$: posición aleatoria en el segmento.
:::

:::formula[Sintéticos para equilibrar las clases]
$$
n_{\text{sint}} = n_0 - n_1
$$

- $n_0$, $n_1$: filas mayoritarias y minoritarias.
:::
