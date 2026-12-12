---
id: metodo-x-13arima-seats
titulo: Método X-13ARIMA-SEATS
titulo_en: X-13ARIMA-SEATS
alias:
  - X-13
  - X-11
  - SEATS
  - ajuste estacional oficial
modulo: 11
submodulo: '11.1'
orden: 5
nivel: avanzado
prerrequisitos:
  - descomposicion-stl
etiquetas:
  - desestacionalización
  - estadística oficial
  - efectos de calendario
  - ARIMA
resumen: >
  X-13ARIMA-SEATS es el método que usan muchas oficinas de estadística para desestacionalizar. Extiende la serie con un
  modelo ARIMA, corrige efectos de calendario y atípicos, y separa los componentes con filtros X-11 o con el modelo SEATS.
formula: 'y_t = T_t \times S_t \times D_t \times I_t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: x13
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Cuando una oficina de estadística publica que el empleo "desestacionalizado" creció en marzo, está quitando efectos que todos conocen: que en diciembre se contrata personal temporal, que Semana Santa cae a veces en marzo y a veces en abril, que un mes con cinco sábados vende más que uno con cuatro. Hacerlo bien con series largas, cambiantes y llenas de atípicos requiere un procedimiento cuidadoso, y el más usado es **X-13ARIMA-SEATS**, desarrollado por la Oficina del Censo de Estados Unidos y empleado también por el INEGI para varios indicadores.

Su lógica tiene tres etapas. Primero, un modelo **regARIMA** ajusta la serie con variables para días hábiles, festividades móviles y atípicos, y la extiende hacia el futuro y el pasado con pronósticos, para que los filtros no pierdan los extremos. Segundo, la serie corregida se descompone: con los promedios móviles iterados de **X-11**, refinados durante décadas, o con **SEATS**, que deriva los componentes del modelo ARIMA ajustado. Tercero, una batería de diagnósticos revisa que no quede estacionalidad residual y que los ajustes sean estables.

## Definición

:::definicion[X-13ARIMA-SEATS]
La serie se modela como $y_t = T_t \times S_t \times D_t \times I_t$ (o en forma aditiva) y el procedimiento consiste en:

1. **Preajuste regARIMA:** $\log y_t = \mathbf{x}_t^\top \boldsymbol{\beta} + z_t$, con $\mathbf{x}_t$ variables de días hábiles, festividades y atípicos, y $z_t$ un proceso SARIMA; el modelo extiende la serie con pronósticos y retropronósticos.
2. **Descomposición:** de la serie corregida se estiman tendencia-ciclo, estacionalidad e irregular con los filtros de X-11 o con la descomposición canónica de SEATS.
3. **Serie desestacionalizada:** $y_t / (S_t \times D_t)$, o $y_t - S_t - D_t$ en el caso aditivo.
:::

:::nota[Qué significa cada símbolo]
- $T_t$: tendencia-ciclo; $S_t$: estacionalidad; $D_t$: efectos de calendario; $I_t$: componente irregular.
- $\mathbf{x}_t$: vector de variables de regresión; $\boldsymbol{\beta}$: sus coeficientes.
- $z_t$: error con estructura SARIMA.
:::

## Cómo usar la visualización

Se muestran diez años de ventas mensuales, desde 2014, con un factor de 1.08 en el mes en que cae Semana Santa y un valor atípico de 25 % en mayo de 2022. Al reproducir, la primera etapa marca los meses con Semana Santa y el atípico, y el encabezado da los factores estimados por la regresión; la segunda muestra los factores estacionales de marzo y abril; la tercera dibuja la serie desestacionalizada junto a la de una descomposición clásica que ignora el calendario. Un interruptor activa la corrección de Semana Santa y otro el tratamiento del atípico.

Experimentos sugeridos: desactivar la corrección de Semana Santa y ver que el factor de abril sube porque absorbe el efecto de la festividad; desactivar el tratamiento del atípico y observar que el factor de mayo se infla en todos los años.

## Ejemplo

Las ventas de un comercio en marzo son 110 y el factor estacional de marzo es 1.05; ese año Semana Santa cayó en marzo y su efecto estimado es un factor de 1.04.

1. Desestacionalizando solo por el mes: $110/1.05 = 104.8$.
2. Corrigiendo también la festividad: $110/(1.05 \times 1.04) = 110/1.092 = 100.7$.
3. Si en febrero la serie desestacionalizada fue 100, la primera cifra sugiere un crecimiento de 4.8 % que en realidad se debe al calendario.

:::figura[Con los dos regresores activos, la regresión estima un factor de Semana Santa cercano al verdadero 1.08 y un factor del atípico cercano a 1.25, y la serie desestacionalizada queda sin saltos en marzo y abril.]{componente="TimeSeriesDecomposer"}
```yaml
modo: x13
pascua: true
atipico: true
semilla: 7
```
:::

## Propiedades

- **Revisiones.** Al llegar datos nuevos, los factores de los meses recientes cambian; los extremos se revisan más.
- **Extensión con pronósticos.** Reduce esas revisiones, porque los filtros simétricos tienen datos a ambos lados.
- **Diagnósticos.** Incluye pruebas de estacionalidad residual y de estabilidad de los factores.

## Errores comunes

- **Ignorar los efectos de calendario.** Festividades móviles y días hábiles se confunden con estacionalidad o con cambios reales.

:::figura[Sin corregir Semana Santa, el factor estacional de abril sube a cerca de 1.05 porque absorbe la festividad, que cayó en abril en nueve de los diez años; con la corrección queda cerca de 0.98.]{componente="TimeSeriesDecomposer"}
```yaml
modo: x13
pascua: false
atipico: true
```
:::

:::figura[Sin tratar el atípico de mayo de 2022, el factor estacional de mayo sube de cerca de 1.02 a cerca de 1.05: un solo mes extraordinario altera la estacionalidad de todos los años.]{componente="TimeSeriesDecomposer"}
```yaml
modo: x13
pascua: true
atipico: false
```
:::
- **Comparar cifras desestacionalizadas de distintas publicaciones.** Las revisiones cambian los valores pasados.
- **Desestacionalizar series sin estacionalidad identificable.** El procedimiento introduce ruido.

## Conexiones

Es la evolución profesional de la [[descomposicion-aditiva-y-multiplicativa]] y de la [[descomposicion-stl]]. Usa un modelo con [[diferenciacion-estacional]] para extender la serie y trata los [[componentes-de-una-serie]] con efectos de calendario adicionales.

## Formulario

:::formula[Modelo multiplicativo de X-13]
$$
y_t = T_t \times S_t \times D_t \times I_t
$$

- $T_t$: tendencia-ciclo; $S_t$: estacionalidad; $D_t$: calendario; $I_t$: irregular.
:::

:::formula[Preajuste regARIMA]
$$
\log y_t = \mathbf{x}_t^\top \boldsymbol{\beta} + z_t
$$

- $\mathbf{x}_t$: variables de calendario y atípicos; $\boldsymbol{\beta}$: coeficientes; $z_t$: error SARIMA.
:::

:::formula[Serie desestacionalizada]
$$
y_t^{\mathrm{SA}} = \frac{y_t}{S_t \times D_t}
$$

- $y_t^{\mathrm{SA}}$: serie desestacionalizada y corregida por calendario.
:::
