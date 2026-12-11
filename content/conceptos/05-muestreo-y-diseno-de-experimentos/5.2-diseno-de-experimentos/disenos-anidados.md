---
id: disenos-anidados
titulo: Diseños anidados
titulo_en: Nested designs
alias:
  - diseño jerárquico
  - factores anidados
  - componentes de varianza
modulo: 5
submodulo: '5.2'
orden: 14
nivel: intermedio
prerrequisitos:
  - diseno-completamente-aleatorizado
relaciones:
  - tipo: contrasta
    id: disenos-factoriales
  - tipo: relacionado
    id: muestreo-multietapa
etiquetas:
  - jerarquía
  - componentes de varianza
  - diseño de experimentos
  - control de calidad
resumen: >
  Diseño en el que los niveles de un factor solo existen dentro de un nivel de otro, como lotes dentro
  de proveedores. Permite descomponer la variación total en una parte por cada nivel de la jerarquía.
formula: 'y_{ijk} = \mu + \alpha_i + \beta_{j(i)} + \varepsilon_{k(ij)}, \qquad \operatorname{Var}(y) = \sigma_A^2 + \sigma_B^2 + \sigma^2'
visualizacion:
  componente: TrialSimulator
  parametros:
    modo: anidado
    grupos: 4
    subgrupos: 3
    replicas: 4
    sdGrupo: 1.5
    sdSubgrupo: 1
    sdError: 0.5
    base: 30
    nombres: [Proveedor, Lote, Medición]
    variable: Pureza del reactivo
    unidad: '%'
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '14'
publicado: true
---

## Intuición

Un laboratorio compra un reactivo a cuatro proveedores; de cada proveedor recibe varios lotes y de cada lote mide la pureza varias veces. Cuando la pureza varía, ¿de dónde viene la variación: de los proveedores, de los lotes de un mismo proveedor o del propio análisis? La respuesta decide qué conviene hacer: cambiar de proveedor, exigir más control de lote o mejorar el método de medición.

El experimento tiene una estructura de árbol: los lotes 1, 2 y 3 del proveedor A no tienen nada que ver con los lotes 1, 2 y 3 del proveedor B; el "lote 1" es distinto en cada proveedor. Se dice que el lote está **anidado** en el proveedor. En un diseño factorial cada nivel de un factor se combina con todos los niveles del otro; en un **diseño anidado**, cada nivel del factor inferior aparece dentro de un solo nivel del superior. El análisis descompone la variación total en tres capas: entre proveedores, entre lotes del mismo proveedor y entre mediciones del mismo lote.

## Definición

:::definicion[Diseño anidado en dos etapas]
Se tienen $a$ niveles del factor $A$; dentro de cada uno, $b$ niveles del factor $B$ propios de ese nivel, y $n$ réplicas en cada combinación. El modelo es
$$
y_{ijk} = \mu + \alpha_i + \beta_{j(i)} + \varepsilon_{k(ij)},
$$
donde $\beta_{j(i)}$ indica el nivel $j$ de $B$ dentro del nivel $i$ de $A$. Si los niveles son muestras aleatorias de poblaciones, $\alpha_i$, $\beta_{j(i)}$ y $\varepsilon_{k(ij)}$ son independientes con varianzas $\sigma_A^2$, $\sigma_B^2$ y $\sigma^2$, llamadas **componentes de varianza**.
:::

La variación total se descompone como $\operatorname{Var}(y_{ijk}) = \sigma_A^2 + \sigma_B^2 + \sigma^2$. Con los cuadrados medios del análisis de varianza ($\mathrm{CM}_A$, $\mathrm{CM}_{B(A)}$, $\mathrm{CM}_E$), cuyos valores esperados son $\sigma^2 + n\sigma_B^2 + bn\sigma_A^2$, $\sigma^2 + n\sigma_B^2$ y $\sigma^2$, las componentes se estiman por el método de momentos:
$$
\hat{\sigma}^2 = \mathrm{CM}_E, \qquad \hat{\sigma}_B^2 = \frac{\mathrm{CM}_{B(A)} - \mathrm{CM}_E}{n}, \qquad \hat{\sigma}_A^2 = \frac{\mathrm{CM}_A - \mathrm{CM}_{B(A)}}{bn}.
$$

:::nota[Qué significa cada símbolo]
- $a$: niveles de $A$ (proveedores); $b$: niveles de $B$ dentro de cada uno (lotes); $n$: réplicas (mediciones).
- $y_{ijk}$: medición $k$ del lote $j$ del proveedor $i$.
- $\mu$: media general; $\alpha_i$: efecto del proveedor; $\beta_{j(i)}$: efecto del lote dentro del proveedor.
- $\varepsilon_{k(ij)}$: error de medición.
- $\sigma_A^2$, $\sigma_B^2$, $\sigma^2$: componentes de varianza de cada nivel.
- $\mathrm{CM}$: cuadrado medio, una suma de cuadrados entre sus grados de libertad.
:::

## Cómo usar la visualización

Cada franja de color es un proveedor; dentro de ella, cada grupo de puntos es un lote, con su media marcada por una línea negra, y cada punto es una medición. La línea punteada de color es la media del proveedor. El encabezado da las tres componentes estimadas y el histograma acumula las estimaciones de la varianza entre proveedores (barras) y entre lotes (línea negra) en 300 estudios.

Experimentos sugeridos:

- Lleva la variación entre proveedores a 0: las franjas se alinean y la mayor parte de la variación viene de los lotes; en el modelo, $1/(1 + 0.25) = 80$ %, y la estimación de una sola simulación se aparta de esa cifra por el ruido.
- Observa que la estimación de la varianza entre proveedores es muy dispersa: con solo 4 proveedores hay poca información sobre ella.
- Sube la variación entre lotes y observa cómo los lotes de un mismo proveedor se separan entre sí.

## Ejemplo

Con 3 proveedores, 2 lotes por proveedor y 2 mediciones por lote, el análisis de varianza da $\mathrm{CM}_A = 30$, $\mathrm{CM}_{B(A)} = 6$ y $\mathrm{CM}_E = 1$.

1. Error de medición: $\hat{\sigma}^2 = 1$.
2. Entre lotes: $\hat{\sigma}_B^2 = (6 - 1)/2 = 2.5$.
3. Entre proveedores: $\hat{\sigma}_A^2 = (30 - 6)/(2 \cdot 2) = 6$.
4. Variación total estimada: $6 + 2.5 + 1 = 9.5$; el 63 % se debe a los proveedores, el 26 % a los lotes y el 11 % a la medición.
5. Mejorar el método de medición reduciría poco la variación; elegir un solo proveedor confiable reduciría la mayor parte.

:::figura[Un caso escolar: alumnos anidados en grupos y grupos anidados en escuelas. La mayor parte de la variación está dentro de los grupos, entre alumnos.]{componente="TrialSimulator"}
```yaml
modo: anidado
grupos: 5
subgrupos: 3
replicas: 6
sdGrupo: 4
sdSubgrupo: 3
sdError: 10
base: 70
nombres: [Escuela, Grupo, Alumno]
variable: Calificación de matemáticas
unidad: puntos
repeticiones: 300
```
:::

## Propiedades

- **Los niveles anidados no se cruzan:** no tiene sentido hablar de la interacción proveedor por lote, porque cada lote pertenece a un solo proveedor.
- **Las componentes de varianza suman la varianza total**, lo que permite asignar porcentajes a cada fuente.
- **Las estimaciones de las capas superiores son las más imprecisas**: dependen del número de niveles de arriba ($a$), no del total de mediciones.
- **Las estimaciones por momentos pueden salir negativas**; se truncan en cero, lo que indica que esa componente es pequeña frente al ruido.

:::figura[Propiedad de las capas superiores: con 8 proveedores en lugar de 4, la estimación de la varianza entre proveedores se vuelve menos dispersa, aunque el número de mediciones por lote no cambie.]{componente="TrialSimulator"}
```yaml
modo: anidado
grupos: 8
subgrupos: 3
replicas: 4
sdGrupo: 1.5
sdSubgrupo: 1
sdError: 0.5
base: 30
nombres: [Proveedor, Lote, Medición]
variable: Pureza del reactivo
unidad: '%'
repeticiones: 300
```
:::

## Errores comunes

- **Analizar un diseño anidado como factorial**, cruzando "lote 1" de todos los proveedores como si fuera el mismo lote.
- **Usar el error de medición para probar diferencias entre proveedores.** Las diferencias entre proveedores se comparan contra la variación entre lotes, que es la capa inmediata inferior.
- **Aumentar las mediciones por lote para estimar mejor la variación entre proveedores**, cuando lo que falta son más proveedores.

:::figura[Error de aumentar las mediciones por lote: con 8 mediciones por lote en lugar de 4, el histograma de la varianza entre proveedores casi no se angosta, porque sigue habiendo solo 4 proveedores.]{componente="TrialSimulator"}
```yaml
modo: anidado
grupos: 4
subgrupos: 3
replicas: 8
sdGrupo: 1.5
sdSubgrupo: 1
sdError: 0.5
base: 30
nombres: [Proveedor, Lote, Medición]
variable: Pureza del reactivo
unidad: '%'
repeticiones: 300
```
:::

## Conexiones

Los diseños anidados formalizan la distinción entre [[unidades-experimentales-y-unidades-de-observacion]] en varias capas y extienden el análisis del [[diseno-completamente-aleatorizado]]. Su estructura es la misma que la del [[muestreo-multietapa]], donde las unidades primarias contienen a las secundarias, y se contrastan con los [[disenos-factoriales]], en los que los factores se cruzan. En regresión se generalizan como modelos mixtos o jerárquicos.

## Formulario

:::formula[Modelo anidado]
$$
y_{ijk} = \mu + \alpha_i + \beta_{j(i)} + \varepsilon_{k(ij)}
$$

- $y_{ijk}$: medición $k$ del nivel $j$ de $B$ dentro del nivel $i$ de $A$.
- $\mu$: media general; $\alpha_i$: efecto del nivel $i$ de $A$; $\beta_{j(i)}$: efecto del nivel $j$ de $B$ dentro de $i$; $\varepsilon_{k(ij)}$: error.
:::

:::formula[Descomposición de la varianza]
$$
\operatorname{Var}(y_{ijk}) = \sigma_A^2 + \sigma_B^2 + \sigma^2
$$

- $\operatorname{Var}(y_{ijk})$: varianza de una medición.
- $\sigma_A^2$, $\sigma_B^2$, $\sigma^2$: componentes de varianza de cada capa.
:::

:::formula[Estimadores por momentos]
$$
\hat{\sigma}^2 = \mathrm{CM}_E, \qquad \hat{\sigma}_B^2 = \frac{\mathrm{CM}_{B(A)} - \mathrm{CM}_E}{n}, \qquad \hat{\sigma}_A^2 = \frac{\mathrm{CM}_A - \mathrm{CM}_{B(A)}}{bn}
$$

- $\hat{\sigma}^2$, $\hat{\sigma}_B^2$, $\hat{\sigma}_A^2$: estimaciones de las componentes de varianza del error, de $B$ y de $A$.
- $\mathrm{CM}_A$, $\mathrm{CM}_{B(A)}$, $\mathrm{CM}_E$: cuadrados medios de cada capa.
- $b$: niveles de $B$ por nivel de $A$; $n$: réplicas por combinación.
:::
