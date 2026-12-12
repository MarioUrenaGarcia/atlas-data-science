---
id: diseno-de-parcelas-divididas
titulo: Diseño de parcelas divididas
titulo_en: Split-plot design
alias:
  - split-plot
  - parcela grande y subparcela
  - parcelas subdivididas
modulo: 5
submodulo: '5.2'
orden: 15
nivel: avanzado
prerrequisitos:
  - disenos-factoriales
  - disenos-anidados
  - bloqueo
relaciones:
  - tipo: relacionado
    id: unidades-experimentales-y-unidades-de-observacion
etiquetas:
  - restricciones de aleatorización
  - dos tamaños de unidad
  - diseño de experimentos
  - agricultura
resumen: >
  Diseño factorial en el que un factor se aplica a unidades grandes y otro a subunidades dentro de
  ellas. Tiene dos errores distintos, y el factor de las subparcelas se estima con más precisión.
formula: 'y_{ijk} = \mu + \rho_i + \alpha_j + \delta_{ij} + \beta_k + (\alpha\beta)_{jk} + \varepsilon_{ijk}'
visualizacion:
  componente: FieldExperiment
  parametros:
    diseno: parcelas-divididas
    filas: 4
    columnas: 6
    tratamientos:
      - nombre: Sin riego
        efecto: 0
      - nombre: Riego por goteo
        efecto: 1
    subtratamientos:
      - nombre: Variedad temprana
        efecto: 0
      - nombre: Variedad intermedia
        efecto: 0.3
      - nombre: Variedad tardía
        efecto: 0.6
    gradiente:
      filas: 1
      columnas: 1
    ruido: 0.25
    ruidoParcela: 0.6
    base: 5
    variable: Rendimiento de sorgo
    unidad: t/ha
    nombreUnidad: Subparcela
    nombreBloque: Bloque
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '14'
publicado: true
---

## Intuición

Un experimento agrícola compara dos formas de riego y tres variedades de sorgo. Instalar el riego por goteo en parcelas pequeñas es caro y poco práctico: la manguera recorre una franja entera. Sembrar variedades distintas, en cambio, se puede hacer en surcos vecinos. La solución práctica es dividir cada bloque en dos franjas grandes, sortear el riego entre ellas, y dentro de cada franja sortear las tres variedades en subparcelas.

Ese es un **diseño de parcelas divididas**. Parece un factorial de 2 por 3, pero la aleatorización tiene dos tamaños: el riego se asignó a parcelas grandes y las variedades a subparcelas. Las subparcelas de una misma franja comparten suelo, drenaje y la misma manguera, así que se parecen entre sí. Por eso hay dos errores: las comparaciones entre variedades se hacen dentro de una franja, con poco ruido; las comparaciones entre riegos se hacen entre franjas, con todo el ruido de franja a franja, y son mucho menos precisas.

## Definición

:::definicion[Diseño de parcelas divididas]
Se tienen $r$ bloques. En cada bloque, los $a$ niveles del factor $A$ se asignan al azar a $a$ **parcelas grandes**; cada parcela grande se divide en $b$ **subparcelas**, a las que se asignan al azar los $b$ niveles del factor $B$. El modelo es
$$
y_{ijk} = \mu + \rho_i + \alpha_j + \delta_{ij} + \beta_k + (\alpha\beta)_{jk} + \varepsilon_{ijk},
$$
donde $\delta_{ij}$, con varianza $\sigma_\delta^2$, es el error de la parcela grande y $\varepsilon_{ijk}$, con varianza $\sigma^2$, el error de la subparcela.
:::

El efecto de $A$ se prueba contra el cuadrado medio del error de parcela grande y los efectos de $B$ y de la interacción contra el error de subparcela. Las varianzas de las comparaciones son
$$
\operatorname{Var}(\bar{y}_{\cdot j' \cdot} - \bar{y}_{\cdot j \cdot}) = \frac{2(\sigma^2 + b\,\sigma_\delta^2)}{rb}, \qquad \operatorname{Var}(\bar{y}_{\cdot\cdot k'} - \bar{y}_{\cdot\cdot k}) = \frac{2\sigma^2}{ra},
$$
de modo que el factor de las subparcelas no carga con $\sigma_\delta^2$.

:::nota[Qué significa cada símbolo]
- $r$: bloques; $a$: niveles del factor de parcela grande; $b$: niveles del factor de subparcela.
- $y_{ijk}$: respuesta del bloque $i$, nivel $j$ de $A$ y nivel $k$ de $B$.
- $\rho_i$: efecto del bloque; $\alpha_j$: efecto de $A$; $\beta_k$: efecto de $B$; $(\alpha\beta)_{jk}$: interacción.
- $\delta_{ij}$: error de parcela grande, con varianza $\sigma_\delta^2$.
- $\varepsilon_{ijk}$: error de subparcela, con varianza $\sigma^2$.
:::

## Cómo usar la visualización

Cada fila es un bloque dividido en dos parcelas grandes (rectángulos de borde grueso); la franja de color bajo cada celda indica el riego sorteado y la letra la variedad sorteada dentro de la parcela grande. El encabezado estima el efecto del riego ($\hat{\tau}$) y la diferencia entre la variedad tardía y la temprana ($\hat{\delta}$). El histograma acumula los errores de estimación de 300 sorteos: barras para el riego, línea negra para las variedades.

Experimentos sugeridos:

- Observa que el histograma del riego es mucho más ancho que el de las variedades.
- Compara en las lecturas los dos errores estándar observados.
- Revisa que dentro de cada parcela grande aparecen las tres variedades una vez.

## Ejemplo

Con $r = 4$ bloques, $a = 2$ riegos y $b = 3$ variedades, supongamos $\sigma = 0.25$ y $\sigma_\delta = 0.6$ t/ha.

1. Varianza de la comparación entre riegos: $\frac{2(0.25^2 + 3 \cdot 0.6^2)}{4 \cdot 3} = \frac{2(0.0625 + 1.08)}{12} = 0.190$; error estándar $0.44$ t/ha.
2. Varianza de la comparación entre dos variedades: $\frac{2 \cdot 0.0625}{4 \cdot 2} = 0.0156$; error estándar $0.125$ t/ha.
3. Las variedades se comparan con un error 3.5 veces menor que los riegos.
4. Grados de libertad: el error de parcela grande tiene $(r-1)(a-1) = 3$; el de subparcela, $a(r-1)(b-1) = 12$.

:::figura[Parcelas divididas en un horno industrial: la temperatura se fija por hornada (parcela grande) y en cada hornada entran piezas de tres recubrimientos (subparcelas).]{componente="FieldExperiment"}
```yaml
diseno: parcelas-divididas
filas: 4
columnas: 6
tratamientos:
  - nombre: 180 °C
    efecto: 0
  - nombre: 220 °C
    efecto: 1.2
subtratamientos:
  - nombre: Recubrimiento 1
    efecto: 0
  - nombre: Recubrimiento 2
    efecto: 0.4
  - nombre: Recubrimiento 3
    efecto: 0.7
gradiente:
  filas: 0.5
  columnas: 0
ruido: 0.2
ruidoParcela: 0.8
base: 10
variable: Resistencia a la corrosión
unidad: cientos de horas
nombreUnidad: Pieza
nombreBloque: Día
repeticiones: 300
```
:::

## Propiedades

- **Dos tamaños de unidad experimental, dos errores**: el análisis debe reflejar cómo se aleatorizó.
- **El factor de subparcela y la interacción se estiman con más precisión** que el factor de parcela grande.
- **Conviene poner en la parcela grande el factor más difícil de cambiar** o el que menos interesa estimar con precisión.
- **Es un factorial con restricción de aleatorización**: se pueden estimar todas las combinaciones, pero no todas con la misma precisión.

:::figura[Propiedad de la precisión desigual: si las parcelas grandes no difieren entre sí más allá del ruido de las subparcelas, los dos factores se estiman con precisión parecida.]{componente="FieldExperiment"}
```yaml
diseno: parcelas-divididas
filas: 4
columnas: 6
tratamientos:
  - nombre: Sin riego
    efecto: 0
  - nombre: Riego por goteo
    efecto: 1
subtratamientos:
  - nombre: Variedad temprana
    efecto: 0
  - nombre: Variedad intermedia
    efecto: 0.3
  - nombre: Variedad tardía
    efecto: 0.6
gradiente:
  filas: 1
  columnas: 0
ruido: 0.25
ruidoParcela: 0
base: 5
variable: Rendimiento de sorgo
unidad: t/ha
nombreUnidad: Subparcela
nombreBloque: Bloque
repeticiones: 300
```
:::

## Errores comunes

- **Analizarlo como un factorial completamente aleatorizado.** El efecto de la parcela grande se prueba con un error demasiado pequeño y aparecen diferencias falsas entre riegos.
- **No darse cuenta de que el experimento es de parcelas divididas.** Ocurre a menudo en la industria, cuando un factor se cambia una vez por día y otro en cada pieza.
- **Esperar mucha precisión en el factor de parcela grande con pocos bloques:** sus grados de libertad son $(r-1)(a-1)$.

:::figura[Error de esperar precisión en el factor de parcela grande con pocos bloques: con solo 2 bloques, el error estándar del riego es varias veces el de las variedades, que se comparan dentro de cada parcela grande.]{componente="FieldExperiment"}
```yaml
diseno: parcelas-divididas
filas: 2
columnas: 6
tratamientos:
  - nombre: Sin riego
    efecto: 0
  - nombre: Riego por goteo
    efecto: 1
subtratamientos:
  - nombre: Variedad temprana
    efecto: 0
  - nombre: Variedad intermedia
    efecto: 0.3
  - nombre: Variedad tardía
    efecto: 0.6
gradiente:
  filas: 1
  columnas: 1
ruido: 0.25
ruidoParcela: 0.6
base: 5
variable: Rendimiento de sorgo
unidad: t/ha
nombreUnidad: Subparcela
nombreBloque: Bloque
repeticiones: 300
```
:::

## Conexiones

El diseño de parcelas divididas es un [[disenos-factoriales|diseño factorial]] con dos tamaños de [[unidades-experimentales-y-unidades-de-observacion|unidad experimental]], y comparte con los [[disenos-anidados]] la idea de una variación en capas. Las parcelas grandes se organizan con [[bloqueo]], y el análisis completo se hace con modelos mixtos, en los que $\delta_{ij}$ es un efecto aleatorio.

## Formulario

:::formula[Modelo de parcelas divididas]
$$
y_{ijk} = \mu + \rho_i + \alpha_j + \delta_{ij} + \beta_k + (\alpha\beta)_{jk} + \varepsilon_{ijk}
$$

- $y_{ijk}$: respuesta de la subparcela con el nivel $k$ del factor de subparcela, en la parcela grande del bloque $i$ con el nivel $j$ del factor de parcela grande.
- $\mu$: media general; $\rho_i$: efecto del bloque; $\alpha_j$: efecto del factor de parcela grande; $\beta_k$: efecto del factor de subparcela; $(\alpha\beta)_{jk}$: interacción.
- $\delta_{ij}$: error de parcela grande; $\varepsilon_{ijk}$: error de subparcela.
:::

:::formula[Varianza de la comparación del factor de parcela grande]
$$
\operatorname{Var}(\bar{y}_{\cdot j' \cdot} - \bar{y}_{\cdot j \cdot}) = \frac{2(\sigma^2 + b\,\sigma_\delta^2)}{rb}
$$

- $\bar{y}_{\cdot j \cdot}$, $\bar{y}_{\cdot j' \cdot}$: medias de dos niveles $j$ y $j'$ del factor de parcela grande, promediadas sobre bloques y subparcelas.
- $r$: bloques; $b$: subparcelas por parcela grande.
- $\sigma_\delta^2$: varianza de parcela grande; $\sigma^2$: varianza de subparcela.
:::

:::formula[Varianza de la comparación del factor de subparcela]
$$
\operatorname{Var}(\bar{y}_{\cdot\cdot k'} - \bar{y}_{\cdot\cdot k}) = \frac{2\sigma^2}{ra}
$$

- $\bar{y}_{\cdot\cdot k}$, $\bar{y}_{\cdot\cdot k'}$: medias de dos niveles $k$ y $k'$ del factor de subparcela.
- $r$: bloques; $a$: niveles del factor de parcela grande; $\sigma^2$: varianza de subparcela.
:::
