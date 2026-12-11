---
id: prueba-chi-cuadrada-de-independencia
titulo: Prueba chi-cuadrada de independencia
titulo_en: Chi-square test of independence
alias:
  - ji cuadrada de independencia
  - prueba de homogeneidad
  - tabla de contingencia
modulo: 6
submodulo: '6.4'
orden: 25
nivel: intermedio
prerrequisitos:
  - prueba-chi-cuadrada-de-bondad-de-ajuste
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - tablas de contingencia
  - asociación
resumen: >
  Evalúa si dos variables categóricas están asociadas comparando los conteos de una tabla de contingencia con
  los esperados si fueran independientes, calculados con los totales de filas y columnas.
formula: '\chi^2 = \sum_{i,j}\frac{(O_{ij} - E_{ij})^2}{E_{ij}},\quad E_{ij} = \frac{R_i C_j}{N},\quad \nu = (r - 1)(c - 1)'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: conteos
    prueba: independencia
    n: 100
    efecto: 0.1
referencias:
  - clave: agresti
  - clave: casella-berger
    capitulo: '10'
publicado: true
---

## Intuición

Se pregunta a dos grupos de personas por su nivel de satisfacción con un servicio (bajo, medio, alto). Si el grupo no influyera en la satisfacción, cada grupo tendría la misma distribución de respuestas, y los conteos de cada celda serían aproximadamente el total de su fila por la proporción de su columna. La **prueba ji cuadrada de independencia** compara la tabla observada con esa tabla esperada.

Los residuos de cada celda (observado menos esperado, escalado) indican dónde está la asociación: celdas con muchos más casos de los esperados en un grupo y menos en el otro. La prueba global solo dice si la asociación es mayor de lo que produciría el azar.

## Definición

:::definicion[Prueba de independencia]
En una tabla de $r$ filas y $c$ columnas con conteos $O_{ij}$, totales de fila $R_i$, de columna $C_j$ y total $N$, bajo $H_0$ de independencia los esperados son $E_{ij} = R_iC_j/N$ y
$$
\chi^2 = \sum_{i=1}^{r}\sum_{j=1}^{c}\frac{(O_{ij} - E_{ij})^2}{E_{ij}} \;\dot\sim\; \chi^2_{(r-1)(c-1)}.
$$
:::

La misma prueba sirve como **prueba de homogeneidad** cuando las filas son grupos muestreados por separado: $H_0$ dice que todos los grupos tienen la misma distribución.

:::nota[Qué significa cada símbolo]
- $O_{ij}$: conteo observado en la fila $i$ y columna $j$; $E_{ij}$: esperado bajo independencia.
- $R_i$, $C_j$: totales de fila y de columna; $N$: total general.
- $r$, $c$: número de filas y columnas; $(r - 1)(c - 1)$: grados de libertad.
:::

## Cómo usar la visualización

Dos grupos de 100 personas responden bajo, medio o alto; en el grupo B la proporción de "alto" es mayor en 0.1. Cada celda muestra el conteo, el esperado y un color según su residuo.

Experimentos sugeridos:

1. Observar los colores: las celdas "bajo" y "alto" muestran residuos opuestos en cada grupo.
2. Subir el efecto a 0.2: los residuos crecen y la prueba rechaza casi siempre.
3. Poner el efecto en 0: los residuos son pequeños y aleatorios, y se rechaza en cerca del 5 %.

## Ejemplo

Preferencia por dos marcas en hombres y mujeres: hombres 10 y 20; mujeres 20 y 10.

1. Totales: filas 30 y 30, columnas 30 y 30, $N = 60$.
2. Esperados: $30 \times 30/60 = 15$ en cada celda.
3. $\chi^2 = 4 \times (5^2/15) = 6.67$ con $(2 - 1)(2 - 1) = 1$ grado de libertad.
4. $p = 0.010$: la preferencia depende del sexo.

:::figura[Grupos de 30 con una diferencia moderada en la satisfacción alta: la prueba la detecta solo a veces.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: independencia
n: 30
efecto: 0.15
```
:::

## Propiedades

- **Grados de libertad** $(r - 1)(c - 1)$.
- **2 x 2:** equivale al cuadrado de la prueba $z$ de dos proporciones.
- **Residuos estandarizados** localizan la asociación.
- **No mide fuerza:** con $N$ grande, asociaciones débiles son significativas; se complementa con la V de Cramér o la razón de momios.

:::figura[Sin asociación y 200 personas por grupo: los residuos son ruido y la prueba rechaza en cerca del 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: independencia
n: 200
efecto: 0
```
:::

## Errores comunes

- **Usarla con esperados pequeños.** Con celdas de esperado menor que 5 conviene la prueba exacta de Fisher.
- **Aplicarla a datos pareados.** Si cada sujeto aparece en dos celdas, corresponde McNemar.
- **Interpretar la significancia como asociación fuerte.** Depende mucho del tamaño de muestra.

:::figura[Grupos de 10: varias celdas tienen esperados menores que 5 y la aproximación ji cuadrada es poco fiable.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: independencia
n: 10
efecto: 0
```
:::

## Conexiones

Extiende la [[prueba-chi-cuadrada-de-bondad-de-ajuste]] a tablas de doble entrada. Para tablas 2 x 2 coincide con la [[prueba-de-proporciones]]; con conteos pequeños se usa la [[prueba-exacta-de-fisher]] y con datos pareados la [[prueba-de-mcnemar]].

## Formulario

:::formula[Esperados bajo independencia]
$$
E_{ij} = \frac{R_i C_j}{N}
$$

- $E_{ij}$: conteo esperado en la fila $i$ y la columna $j$; $R_i$: total de la fila $i$; $C_j$: total de la columna $j$; $N$: total.
:::

:::formula[Estadístico]
$$
\chi^2 = \sum_{i,j}\frac{(O_{ij} - E_{ij})^2}{E_{ij}} \;\dot\sim\; \chi^2_{(r-1)(c-1)}
$$

- $\chi^2$: estadístico; $O_{ij}$, $E_{ij}$: conteos observados y esperados; $r$, $c$: número de filas y columnas; $\chi^2_{(r-1)(c-1)}$: distribución de referencia.
:::

:::formula[Residuo de Pearson]
$$
r_{ij} = \frac{O_{ij} - E_{ij}}{\sqrt{E_{ij}}}
$$

- $r_{ij}$: residuo de la celda; $O_{ij}$, $E_{ij}$: observado y esperado. Valores mayores que 2 en magnitud señalan celdas con desviación notable.
:::
